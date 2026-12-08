import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=4641, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--window-size=390,844']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,160)));
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction('window.__g && window.__g.startRun && window.__g.S',{timeout:60000});
const info={};
// 1) PUSH: the acceleration phase right after the start
await pg.evaluate(()=>{ const g=window.__g; g.startRun(777,80); g.S.invul=999; g.S.pu.shield=0; });
await pg.waitForFunction('window.__g.S.speed>=5.5',{timeout:40000});
await pg.evaluate(()=>{ const g=window.__g; g.S.paused=true; g.S.invul=999; g.S.pu.shield=0; });
await new Promise(r=>setTimeout(r,350));
info.push=await pg.evaluate(()=>({s:+window.__g.S.s.toFixed(1),spd:+window.__g.S.speed.toFixed(2),y:+window.__g.S.y.toFixed(2)}));
await pg.screenshot({path:'/downloads/st-push.png'});
// 2) RIDE: steady cruise
await pg.evaluate(()=>{ const g=window.__g; g.S.paused=false; });
await pg.waitForFunction('window.__g.S.speed>=13.85',{timeout:40000});
await new Promise(r=>setTimeout(r,500));
await pg.evaluate(()=>{ const g=window.__g; g.S.paused=true; g.S.invul=999; g.S.pu.shield=0; });
await new Promise(r=>setTimeout(r,250));
info.ride=await pg.evaluate(()=>({s:+window.__g.S.s.toFixed(1),spd:+window.__g.S.speed.toFixed(2),y:+window.__g.S.y.toFixed(2)}));
await pg.screenshot({path:'/downloads/st-ride.png'});
// 3) JUMP APEX: drive the real jump physics to the top of the arc
await pg.evaluate(()=>{ const g=window.__g,S=g.S; S.paused=false; S.y=0.02; S.vy=10.526316; S.jumped=1; S.coy=9;
  window.__apex=setInterval(()=>{ if(S.vy<=0 && S.y>0.5){ S.paused=true; clearInterval(window.__apex); } },4); });
await pg.waitForFunction('window.__g.S.paused===true',{timeout:15000});
await new Promise(r=>setTimeout(r,200));
info.apex=await pg.evaluate(()=>({s:+window.__g.S.s.toFixed(1),spd:+window.__g.S.speed.toFixed(2),y:+window.__g.S.y.toFixed(2),vy:+window.__g.S.vy.toFixed(2)}));
await pg.screenshot({path:'/downloads/st-apex.png'});
// 4) LANDING: first frame back on the deck
await pg.evaluate(()=>{ const g=window.__g,S=g.S; S.paused=false;
  window.__land=setInterval(()=>{ if(S.y<=0.06){ S.paused=true; clearInterval(window.__land); } },4); });
await pg.waitForFunction('window.__g.S.paused===true',{timeout:15000}).catch(()=>{});
await new Promise(r=>setTimeout(r,200));
info.land=await pg.evaluate(()=>({s:+window.__g.S.s.toFixed(1),spd:+window.__g.S.speed.toFixed(2),y:+window.__g.S.y.toFixed(3)}));
await pg.screenshot({path:'/downloads/st-land.png'});
console.log(JSON.stringify({info,errs}));
await b.close(); srv.close(); process.exit(0);
