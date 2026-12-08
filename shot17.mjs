import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5227, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
const info=await pg.evaluate(()=>{const g=window.__g;g.startRun(1,0);for(let s=0;s<900;s+=40)g.advance(s);
  const out=[];const seen=new Set();
  for(const c of g.chunksRef()) for(const e of c.ents){ if(e.type!=='block'||e.dead) continue; const k=e.h.toFixed(2)+'|'+e.slide; if(seen.has(k))continue; seen.add(k); out.push({s:e.s,lane:e.lane,h:e.h,slide:!!e.slide}); }
  return out.sort((a,b)=>a.s-b.s);});
console.log(JSON.stringify(info.slice(0,12)));
const pick=(pred)=>{const f=info.filter(pred)[0];return f||null;};
const block=pick(p=>!p.slide&&p.h>1.6)||pick(p=>!p.slide);
const sign=pick(p=>p.slide);
for(const [name,o] of [['block',block],['sign',sign]]){
  if(!o) { console.log('missing '+name); continue; }
  await pg.evaluate((o)=>{const g=window.__g;const S=g.S;S.s=o.s-9;S.level=g.levelAt(o.s-9);g.advance(o.s-9);
    const a=g.sample(o.s-9), b2=g.sample(o.s);
    const eye=a.p.clone().addScaledVector(a.R,o.lane*2.4).addScaledVector(a.U,1.6);
    const tgt=b2.p.clone().addScaledVector(b2.R,o.lane*2.4).addScaledVector(b2.U,0.95);
    g.camera.position.copy(eye); g.camera.lookAt(tgt); g.camera.updateMatrixWorld(true); g.render();}, o);
  await new Promise(r=>setTimeout(r,1500));
  await pg.screenshot({path:'/downloads/eye-'+name+'-6385377.png'});
}
await b.close(); srv.close(); process.exit(0);
