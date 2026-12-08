import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5150, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
await new Promise(r=>setTimeout(r,5000));
const r=await pg.evaluate(()=>{ const g=window.__g,S=g.S,T=window.__THREE;
  g.renderer.setSize(150,300,false); g.startRun(777,10);
  for(let i=0;i<60;i++){ S.invul=999; S.pu.shield=0; S.boostT=0; g.step(1/60); }
  const pl=g.playerRef(); const pos=new T.Vector3(); pl.getWorldPosition(pos);
  /* side view: 2.4 m to the rider's right, 0.75 m up, looking at the deck */
  const f=g.sample(S.s); const cam=g.camera;
  cam.position.copy(pos).addScaledVector(f.R, 2.4).add(new T.Vector3(0,.75,0)).addScaledVector(f.F, .6);
  cam.lookAt(pos.x, pos.y+.55, pos.z); cam.updateMatrixWorld();
  g.renderer.setSize(390,844,false); g.renderer.render(g.scene,g.camera);
  return {lock:window.__deckLock, boardY:+(window.__deckRest!==undefined?window.__deckRest:0), png:g.renderer.domElement.toDataURL('image/png')};
});
fs.writeFileSync('/downloads/deck-side.png', Buffer.from(r.png.split(',')[1],'base64')); delete r.png;
console.log(JSON.stringify(r));
await b.close(); srv.close(); process.exit(0);
