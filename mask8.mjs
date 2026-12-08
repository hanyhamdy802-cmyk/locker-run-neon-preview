import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5189, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3000));
const out=await pg.evaluate(()=>{ const g=window.__g, T=window.__THREE, rt=window.__outline.rt, scene=g.scene, cam=g.camera||window.__camera;
  const av = window.__avatarModel;
  const passes = window.__composer.passes.map(p=>({t:p.constructor.name, hasCam: !!p.camera, camSameAsGcam: p.camera===cam, enabled: p.enabled!==false}));
  let chain=[]; for(let o=av;o;o=o.parent) chain.push({n:o.name||o.type, vis:o.visible, layers:o.layers.mask, parentScene:o.parent===scene});
  const wp=new T.Vector3(); av.getWorldPosition(wp);
  const camPos=new T.Vector3(); cam.getWorldPosition(camPos);
  const prev=g.renderer.getRenderTarget();
  // direct render of ONLY the avatar subtree via a temp scene
  const tmp=new T.Scene(); const avCopyParents=[]; // can't reparent skinned mesh safely; instead hide all roots except avatar chain
  const keep=new Set(); for(let o=av;o;o=o.parent) keep.add(o);
  const hid=[]; for(const c of scene.children){ if(!keep.has(c)&&c.visible){c.visible=false;hid.push(c);} }
  const info=g.renderer.info.render; info.calls=0; info.triangles=0;
  g.renderer.setRenderTarget(rt); g.renderer.setClearColor(0x000000,1); g.renderer.clear();
  g.renderer.render(scene, cam);
  const calls=info.calls, tris=info.triangles;
  const buf=new Uint8Array(rt.width*rt.height*4); g.renderer.readRenderTargetPixels(rt,0,0,rt.width,rt.height,buf); let n=0; for(let i=0;i<buf.length;i+=4) if(buf[i]>8) n++;
  for(const c of hid)c.visible=true; g.renderer.setRenderTarget(prev||null);
  // what does the full composer render report
  window.__composer.render(); const fullCalls=g.renderer.info.render.calls, fullTris=g.renderer.info.render.triangles;
  return {passes, chain, wp:[+wp.x.toFixed(2),+wp.y.toFixed(2),+wp.z.toFixed(2)], camPos:[+camPos.x.toFixed(2),+camPos.y.toFixed(2),+camPos.z.toFixed(2)], dist:+wp.distanceTo(camPos).toFixed(2), calls, tris, n, fullCalls, fullTris, rtSize:[rt.width,rt.height]}; });
console.log(JSON.stringify(out,null,1));
await b.close(); srv.close(); process.exit(0);
