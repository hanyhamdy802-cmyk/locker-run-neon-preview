import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const PORT = 4388, ROOT = path.resolve('dist');
const MIME = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.bin':'application/octet-stream'};
const srv = http.createServer((q,r)=>{ let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p+='index.html'; if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');} r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'}); fs.createReadStream(p).pipe(r); }).listen(PORT);
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome', headless:'new', args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--window-size=390,844']});
const pg = await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,140)));
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction('window.__g && window.__g.startRun',{timeout:60000});
await pg.evaluate(()=>{ window.__g.startRun(777,80); });
await new Promise(r=>setTimeout(r,3000));
const rows = await pg.evaluate(()=>{
  const g=window.__g, cam=g.camera, THREE=window.__THREE, P=g.playerRef().position;
  const f=new THREE.Vector3(); cam.getWorldDirection(f); f.y=0; f.normalize();
  const fog=g.scene.fog||null; const fogFar = fog? (fog.isFogExp2? Math.sqrt(4.6)/fog.density : fog.far) : 999;
  const out=[];
  for(const F of [82,70,62,55]){
    let PIN=F; if(!cam.__pin){Object.defineProperty(cam,'fov',{get:()=>cam.__pinv,set:()=>{}});cam.__pin=true;}
    cam.__pinv=F; cam.updateProjectionMatrix();
    const proj=(d)=>{const v=new THREE.Vector3(P.x+f.x*d,P.y-1.0,P.z+f.z*d).project(cam);return v;};
    let enter=0,exit=0;
    for(let d=400;d>=2;d-=0.25){const s=proj(d);const ok=s.z<1&&Math.abs(s.x)<=1&&s.y>=-1&&s.y<=1&&d<=fogFar;if(ok){if(!enter)enter=d;exit=d;}}
    out.push({fov:F,enter:+enter.toFixed(1),exit:+exit.toFixed(1),len:+(enter-exit).toFixed(1),cross:+((enter-exit)/14).toFixed(2),
      scale:+(Math.tan(82*Math.PI/360)/Math.tan(F*Math.PI/360)).toFixed(2)});
  }
  out.fogFar=+fogFar.toFixed(1); out.camY=+(cam.position.y).toFixed(2);
  return out;
});
const FOG=rows.fogFar; delete rows.fogFar; const CAMY=rows.camY; delete rows.camY;
console.log(JSON.stringify({rows,fogFar:FOG,camY:CAMY,errs}));
for(const F of [82,70,62,55]){
  await pg.evaluate((F)=>{ const cam=window.__g.camera; cam.__pinv=F; cam.updateProjectionMatrix(); },F);
  await new Promise(r=>setTimeout(r,260));
  await pg.screenshot({path:'/downloads/fov'+F+'.png'});
}
await b.close(); srv.close();
