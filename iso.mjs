import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5115, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,6000));
await pg.evaluate(()=>{ const g=window.__g; g.startRun(777,0); const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden'); });
const res=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,D=window.__dbg,TH=window.__THREE;
  let n=0; while(S.s<600 && n++<90000){ S.invul=999; g.upd(1/60); }
  const cw=g.renderer.domElement.width, ch=g.renderer.domElement.height;
  const c2=document.createElement('canvas'); c2.width=cw; c2.height=ch; const ctx=c2.getContext('2d');
  const shot=()=>{ if(window.__composer)window.__composer.render();else g.renderer.render(g.scene,g.camera);
    ctx.clearRect(0,0,cw,ch); ctx.drawImage(g.renderer.domElement,0,0); const d=ctx.getImageData(0,0,cw,ch).data;
    let s=0, roadS=0, roadN=0; const y0=Math.round(ch*0.42), y1=Math.round(ch*0.56);
    for(let y=0;y<ch;y++) for(let x=0;x<cw;x++){ const i=(y*cw+x)*4; const L=0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2]; s+=L;
      if(y>=y0&&y<=y1&&x>60&&x<cw-60){ roadS+=L; roadN++; } }
    return {frame:+(s/(cw*ch)).toFixed(2), road:+(roadS/Math.max(1,roadN)).toFixed(2)}; };
  const out={};
  out.base=shot();
  const passes=D.composer.passes.slice(); const grade=passes.find(p=>p.uniforms&&p.uniforms.uAmt);
  if(grade){ grade.enabled=false; out.noGrade=shot(); grade.enabled=true; }
  D.roadSheenMat.opacity=0; out.noSheen=shot(); D.roadSheenMat.opacity=.16;
  const r0=D.roadMat.roughness, m0=D.roadMat.metalness; D.roadMat.roughness=.92; D.roadMat.metalness=.02; out.rough92=shot(); D.roadMat.roughness=r0; D.roadMat.metalness=m0;
  const b0=[D.bloomPass.strength,D.bloomPass.radius,D.bloomPass.threshold]; D.bloomPass.strength=.80; D.bloomPass.radius=.30; D.bloomPass.threshold=.72; out.oldBloom=shot();
  D.bloomPass.strength=b0[0]; D.bloomPass.radius=b0[1]; D.bloomPass.threshold=b0[2];
  return out; });
console.log(JSON.stringify(res,null,1));
await b.close(); srv.close(); process.exit(0);
