import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=6900+Math.floor(Math.random()*90), ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary','.bin':'application/octet-stream','.json':'application/json'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:412,height:915,deviceScaleFactor:1,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g&&window.__avatar&&window.__avatar.ready,{timeout:150000});
await pg.evaluate(()=>{ window.__startLevel(1); window.__g.advance(22); });
await new Promise(r=>setTimeout(r,2200));
const shot=async(file,slide)=>{
  const info=await pg.evaluate((slide)=>{
    const g=window.__g,S=g.S,cam=g.camera;
    if(slide){ S.slide=0.7; } else { S.slide=0; }
    return new Promise(res=>setTimeout(()=>{
      const f=g.sample(S.s), p=f.p.clone();
      const camPos=p.clone().addScaledVector(f.F,1.75).addScaledVector(f.U,0.42).addScaledVector(f.R,0.45);
      cam.position.copy(camPos); cam.lookAt(p.clone().addScaledVector(f.U,0.30)); cam.updateMatrixWorld();
      window.__silhouetteMask(); window.__composer.render();
      const c=g.renderer.domElement;
      res({url:c.toDataURL('image/jpeg',0.92), slide:+S.slide.toFixed(2), s:+S.s.toFixed(1)});
    }, slide?380:60));
  },slide);
  fs.writeFileSync(file, Buffer.from(info.url.split(',')[1],'base64'));
  console.log(file, JSON.stringify({s:info.s,slide:info.slide}));
};
await shot('/downloads/shots/shoe-rest.jpg', false);
await shot('/downloads/shots/shoe-slide.jpg', true);
await b.close(); srv.close(); process.exit(0);
