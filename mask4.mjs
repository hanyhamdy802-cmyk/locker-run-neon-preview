import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5181, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3000));
const out=await pg.evaluate(()=>{ const g=window.__g, T=window.__THREE; const rt=window.__outline.rt;
  const rd=()=>{ const buf=new Uint8Array(rt.width*rt.height*4); g.renderer.readRenderTargetPixels(rt,0,0,rt.width,rt.height,buf); let n=0; for(let i=0;i<buf.length;i+=4) if(buf[i]>8) n++; return n; };
  const cam=g.camera||null; const scene=g.scene;
  const rd2=rd;
  const step=(fn)=>{ fn(); return rd2(); };
  const camL=window.__g.camera||null;
  // find the real camera used by the game
  let realCam=null; window.__g.scene.traverse(()=>{}); 
  const C1=step(()=>{ window.__g.player.traverse(o=>{if(o.isMesh)o.layers.enable(2);}); });
  const camObj=(window.__dbg&&window.__dbg.camera)||null;
  window.__silhouetteMask(); const M0=rd2();
  // A: plain render into rt with no override, no layer filter
  const prevRT=g.renderer.getRenderTarget();
  g.renderer.setRenderTarget(rt); g.renderer.setClearColor(0x000000,1); g.renderer.clear(); g.renderer.render(scene, g.renderer.__cam||window.__cam||g.camera||cam);
  const A=rd();
  // B: override material white
  scene.overrideMaterial = new T.MeshBasicMaterial({color:0xffffff});
  g.renderer.setRenderTarget(rt); g.renderer.clear(); g.renderer.render(scene, cam);
  const Bv=rd();
  scene.overrideMaterial=null;
  g.renderer.setRenderTarget(prevRT||null);
  return {C1, M0, A, B:Bv, hasDbgCam: !!camObj, hasCam:!!cam, camLayers: cam? cam.layers.mask : null, playerMeshes:(()=>{let n=0;g.player.traverse(o=>{if(o.isMesh)n++;});return n;})()}; });
console.log(JSON.stringify(out));
await b.close(); srv.close(); process.exit(0);
