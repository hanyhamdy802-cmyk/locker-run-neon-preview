import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5082, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:40000});
await new Promise(r=>setTimeout(r,6000));
const st=await pg.evaluate(()=>{
  const g=window.__g,S=g.S;
  const boot=document.getElementById('boot').classList.contains('hidden');
  g.startRun(777,0);
  const a={bootHidden:boot,run:S.run,paused:S.paused,s:S.s,speed:S.speed};
  let n=0; while(S.s<380 && n++<3000){ S.invul=999; g.step(0.2); }
  const c={s:+S.s.toFixed(1),run:S.run,paused:S.paused,speed:+(S.speed||0).toFixed(2)};
  for(let i=0;i<3;i++){ S.invul=999; g.upd(1/60); }
  const d={s:+S.s.toFixed(1),speed:+(S.speed||0).toFixed(2),hud:{m:document.getElementById('meters').textContent,spd:document.getElementById('spd').textContent,score:document.getElementById('dist').textContent}};
  window.__keep=setInterval(()=>{try{S.invul=999;}catch(e){}},16); return {a,c,d};
});
await new Promise(r=>setTimeout(r,3600));
await pg.screenshot({path:'/downloads/lr-neon-L4.png'});
const fin=await pg.evaluate(()=>({s:+window.__g.S.s.toFixed(1),speed:+window.__g.S.speed.toFixed(1),coins:window.__g.S.coins,hud:{m:document.getElementById('meters').textContent,spd:document.getElementById('spd').textContent,score:document.getElementById('dist').textContent,coins:document.getElementById('coins').textContent}}));
console.log(JSON.stringify({st,fin,errs}));
await b.close(); srv.close(); process.exit(0);
