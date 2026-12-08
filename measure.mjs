import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5600+Math.floor(Math.random()*300), ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const tasks=JSON.parse(process.argv[2]); const DPR=+(process.argv[3]||2);
const T0=Date.now(); const log=(m)=>console.log(((Date.now()-T0)/1000).toFixed(1)+'s '+m);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:412,height:915,deviceScaleFactor:DPR,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:150000}); log('ready');
await pg.evaluate(()=>{
  const R=window.__g.renderer, gl=R.getContext(), W=()=>R.domElement.width, H=()=>R.domElement.height;
  window.__frame=()=>{ window.__silhouetteMask(); window.__composer.render(); };
  window.__px=()=>{ const w=W(),h=H(),buf=new Uint8Array(w*h*4); gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf); return {w,h,buf}; };
  window.__lum=(buf,w,h,x0,y0,x1,y1)=>{ let s=0,n=0,mx=0; for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=((h-1-y)*w+x)*4; const l=(0.2126*buf[i]+0.7152*buf[i+1]+0.0722*buf[i+2])/255; s+=l;n++; if(l>mx)mx=l;} return {mean:+(s/n).toFixed(4),max:+mx.toFixed(4),n}; };
  window.__proj=(v)=>{ const p=v.clone().project(window.__g.camera); return {x:(p.x*.5+.5)*W(), y:(.5-p.y*.5)*H(), z:p.z}; };
});
const out=[];
for(const t of tasks){
  await pg.evaluate((n,d)=>{ window.__startLevel(n); window.__g.S.s=d-1; window.__g.advance(d-1); }, t.level, t.dist);
  // let the real loop run a few frames so camera/pose settle
  let ok=false;
  for(let i=0;i<80;i++){ await new Promise(r=>setTimeout(r,120)); const st=await pg.evaluate(()=>({s:window.__g.S.s,over:window.__g.S.over})); if(st.s>=t.dist||st.over){ok=true;break;} }
  const res=await pg.evaluate((t)=>{
    const S=window.__g.S; window.__frame();
    const P=window.__px(); const {w,h,buf}=P;
    const pj=window.__proj(window.__g.player.position);
    // regions in device px
    const cx=Math.round(pj.x), cy=Math.round(pj.y);
    const roadBehind=window.__lum(buf,w,h,cx-70,cy+40,cx+70,cy+140);
    const roadFar=window.__lum(buf,w,h,Math.round(w*.35),Math.round(h*.42),Math.round(w*.65),Math.round(h*.5));
    const sky=window.__lum(buf,w,h,0,0,w,Math.round(h*.12));
    const feet=window.__lum(buf,w,h,cx-60,cy+10,cx+60,cy+50);
    // rim: brightest pixel in a box around the rider
    const rimBox=window.__lum(buf,w,h,Math.max(0,cx-80),Math.max(0,cy-190),Math.min(w,cx+80),Math.min(h,cy+30));
    // edge line profile: five samples along the road centre column offsets
    const edge=[];
    for(const fy of [.55,.63,.71,.79,.87]){ const y=Math.round(h*fy); const seg=window.__lum(buf,w,h,Math.round(w*.02),y,Math.round(w*.20),y+6); edge.push(seg.max); }
    return {s:+S.s.toFixed(1),speed:+S.speed.toFixed(1),rate:+(window.__runRate||0).toFixed(2),level:S.level+1,proj:{x:cx,y:cy},roadBehind,roadFar,sky,feet,rimBox,edge,w,h};
  }, t);
  res.name=t.name; out.push(res); log('measured '+t.name+' s='+res.s+' spd='+res.speed+' rim='+res.rimBox.max+' road='+res.roadBehind.mean+' edge='+res.edge.join(','));
  if(t.out){ const durl=await pg.evaluate(()=>{ window.__frame(); return window.__g.renderer.domElement.toDataURL('image/png'); }); fs.writeFileSync(t.out, Buffer.from(durl.split(',')[1],'base64')); log('shot '+t.out); }
}
console.log('RESULTS '+JSON.stringify(out));
await b.close(); srv.close(); process.exit(0);
