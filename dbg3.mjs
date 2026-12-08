import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5163, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3000));
const out=await pg.evaluate(()=>{ const g=window.__g; const pl=g.player;
  window.__silhouetteMask();
  const rt=window.__outline.rt; const buf=new Uint8Array(rt.width*rt.height*4);
  g.renderer.readRenderTargetPixels(rt,0,0,rt.width,rt.height,buf);
  let nz=0,mx=0; for(let i=0;i<buf.length;i+=4){ if(buf[i]>8) nz++; if(buf[i]>mx) mx=buf[i]; }
  const after=[]; pl.traverse(o=>{ if(o.isMesh) after.push(o.layers.mask); });
  return {n:after.length, after:after.slice(0,3), maskNonZero:nz, maskMax:mx, camMask:g.camera? null:null}; });
console.log(JSON.stringify(out));
await b.close(); srv.close(); process.exit(0);
