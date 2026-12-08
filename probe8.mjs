import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5099, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,300)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:40000});
await new Promise(r=>setTimeout(r,6000));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S; g.startRun(777,0);
  let n=0; while(S.s<150 && n++<2000){ S.invul=999; g.step(0.2); }
  S.invul=999; g.upd(1/60);
  const c=window.__composer, r=g.renderer, res={};
  res.passes=c.passes.map(p=>({t:p.constructor.name,en:p.enabled,rts:p.renderToScreen}));
  res.sizes={rt1:[c.renderTarget1.width,c.renderTarget1.height],rt2:[c.renderTarget2.width,c.renderTarget2.height],buf:[c._width,c._height],renderer:r.getSize(new (window.__THREE.Vector2)()).toArray()};
  try{ c.render(); res.threw=null; }catch(e){ res.threw=String(e&&e.message||e); }
  const THREE=window.__THREE;
  const rt=new THREE.WebGLRenderTarget(390,844,{depthBuffer:true});
  r.setRenderTarget(rt); r.render(g.scene,g.camera);
  const px=new Uint8Array(4); r.readRenderTargetPixels(rt,195,700,1,1,px); res.plainRTPixel=[...px];
  r.setRenderTarget(null);
  const gl=r.domElement,c2=document.createElement('canvas');c2.width=gl.width;c2.height=gl.height;const ctx=c2.getContext('2d');
  ctx.drawImage(gl,0,0); const d=ctx.getImageData(195,700,1,1).data; res.canvasAfterDirect=[...d];
  res.clearAlpha=r.getClearAlpha(); res.alpha=r.getContext().getContextAttributes().alpha;
  return res;
});
console.log(JSON.stringify(out));
console.log('ERRS',JSON.stringify(errs));
await b.close(); srv.close(); process.exit(0);
