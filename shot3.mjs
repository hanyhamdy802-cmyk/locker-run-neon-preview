import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5079, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,300)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:90000});
await pg.waitForFunction(()=>{const b=document.getElementById('boot');return b&&b.classList.contains('hidden');},{timeout:120000});
const info=await pg.evaluate(()=>{
  const g=window.__g,S=g.S;
  g.startRun(777,0);
  const st={afterStart:{s:S.s,run:S.run,paused:S.paused,speed:S.speed}};
  let n=0; while(S.s<380 && n++<4000){ S.invul=999; g.step(0.2); }
  st.afterStep={s:+S.s.toFixed(1),run:S.run,paused:S.paused,speed:+(S.speed||0).toFixed(2),coins:S.coins};
  for(let i=0;i<2;i++){ S.invul=999; g.upd(1/60); }
  st.afterUpd={s:+S.s.toFixed(1),speed:+(S.speed||0).toFixed(2),coins:S.coins,
    hud:{m:document.getElementById('meters').textContent,spd:document.getElementById('spd').textContent,score:document.getElementById('dist').textContent,coins:document.getElementById('coins').textContent}};
  return st;
});
await new Promise(r=>setTimeout(r,3200));
await pg.screenshot({path:'/downloads/lr-neon-L3.png'});
console.log(JSON.stringify({info,errs}));
await b.close(); srv.close(); process.exit(0);
