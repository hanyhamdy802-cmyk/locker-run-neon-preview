import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5096, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:40000});
await new Promise(r=>setTimeout(r,6000));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S; g.startRun(777,0);
  let n=0; while(S.s<150 && n++<2000){ S.invul=999; g.step(0.2); }
  S.invul=999; g.upd(1/60);
  const gl=g.renderer.domElement,c2=document.createElement('canvas');c2.width=gl.width;c2.height=gl.height;const ctx=c2.getContext('2d');
  const sample=()=>{ctx.drawImage(gl,0,0);const W=c2.width,H=c2.height;const d=ctx.getImageData(0,Math.floor(H*.78),W,Math.floor(H*.2)).data;let s=0,mx=0;for(let i=0;i<d.length;i+=4){const l=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];s+=l;if(l>mx)mx=l;}return {mean:+(s/(d.length/4)).toFixed(1),max:+mx.toFixed(0)};};
  const res={hasComposer:!!window.__composer,bloom:!!window.__bloom,strength:window.__bloom&&window.__bloom.strength};
  res.beforeComposer=sample();
  if(window.__composer){ window.__composer.render(); res.afterComposer=sample(); }
  if(window.__bloom){ window.__bloom.strength=3; if(window.__composer) window.__composer.render(); res.afterBloom3=sample(); window.__bloom.strength=1.25; }
  res.calls=g.renderer.info.render.calls;
  return res;
});
console.log(JSON.stringify(out));
await b.close(); srv.close(); process.exit(0);
