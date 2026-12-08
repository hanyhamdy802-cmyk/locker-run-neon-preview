import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5165, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3000));
const out=await pg.evaluate(()=>{ const g=window.__g; const pl=g.player;
  // A: layer-filtered render via the shipped function
  window.__silhouetteMask();
  const rt0=window.__outline.rt; const b0=new Uint8Array(rt0.width*rt0.height*4); g.renderer.readRenderTargetPixels(rt0,0,0,rt0.width,rt0.height,b0);
  let a0=0; for(let i=0;i<b0.length;i+=4) if(b0[i]>8) a0++;
  // B: same render but with the camera on all layers, no override material
  const rt=window.__outline.rt; const cam=g.renderer.xr? null:null;
  const T=window.__THREE; const camObj = (window.__cam||null);
  g.renderer.setRenderTarget(rt); g.renderer.setClearColor(0x000000,1); g.renderer.clear();
  const savedOv = g.scene.overrideMaterial; g.scene.overrideMaterial = null;
  g.renderer.render(g.scene, (window.__dbgCam||g.camera||null) && (window.__dbgCam||g.camera));
  g.scene.overrideMaterial = savedOv;
  const b1=new Uint8Array(rt.width*rt.height*4); g.renderer.readRenderTargetPixels(rt,0,0,rt.width,rt.height,b1);
  let a1=0; for(let i=0;i<b1.length;i+=4) if(b1[i]>8) a1++;
  g.renderer.setRenderTarget(null);
  window.__silhouetteMask();
  const rt=window.__outline.rt; const buf=new Uint8Array(rt.width*rt.height*4);
  g.renderer.readRenderTargetPixels(rt,0,0,rt.width,rt.height,buf);
  let nz=0,mx=0; for(let i=0;i<buf.length;i+=4){ if(buf[i]>8) nz++; if(buf[i]>mx) mx=buf[i]; }
  const after=[]; pl.traverse(o=>{ if(o.isMesh) after.push(o.layers.mask); });
  return {n:after.length, after:after.slice(0,3), maskNonZero:nz, maskMax:mx, shippedMask:a0, normalSceneRender:a1, hasCam: !!g.camera}; });
console.log(JSON.stringify(out));
await b.close(); srv.close(); process.exit(0);
