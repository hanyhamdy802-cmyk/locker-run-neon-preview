import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const PORT = 4391, ROOT = path.resolve('dist');
const MIME = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.bin':'application/octet-stream'};
const srv = http.createServer((q,r)=>{ let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p+='index.html'; if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');} r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'}); fs.createReadStream(p).pipe(r); }).listen(PORT);
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome', headless:'new', args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--window-size=390,844']});
const pg = await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,140)));
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction('window.__g && window.__g.startRun',{timeout:60000});
await pg.evaluate(()=>{ window.__g.startRun(777,80); });
await pg.waitForFunction('window.__g.S && window.__g.S.speed >= 13.9',{timeout:60000});
await new Promise(r=>setTimeout(r,120));
const st = await pg.evaluate(()=>{
  const g=window.__g; let how='';
  if(g.S){ g.S.paused=true; how='g.S'; }
  else { const el=[...document.querySelectorAll('*')].find(e=>/pause/i.test(e.id||'')); if(el){ el.click(); how='click:'+el.id; } else how='none'; }
  document.querySelectorAll('[id*=pause],[id*=Pause]').forEach(e=>{ if(!/btn|Btn|button/i.test(e.id||'')) e.classList.add('hidden'); });
  const cam=g.camera; let PIN=cam.fov; Object.defineProperty(cam,'fov',{get:()=>PIN,set:()=>{}});
  window.__pin=(v)=>{PIN=v;cam.updateProjectionMatrix();};
  const P=g.playerRef().position;
  return {how, s:g.S?+g.S.s.toFixed(2):null, x:+P.x.toFixed(2), spd:g.S?+g.S.speed.toFixed(2):null, pausedEl:document.querySelectorAll('.hidden').length};
});
for(const F of [82,70,62,55]){
  await pg.evaluate((F)=>{ window.__pin(F); },F);
  await new Promise(r=>setTimeout(r,300));
  await pg.screenshot({path:'/downloads/fx'+F+'.png'});
}
const st2 = await pg.evaluate(()=>{ const g=window.__g; const P=g.playerRef().position; return {s:g.S?+g.S.s.toFixed(2):null, x:+P.x.toFixed(2), spd:g.S?+g.S.speed.toFixed(2):null}; });
console.log(JSON.stringify({st,st2,errs}));
await b.close(); srv.close();
