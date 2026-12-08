import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4190);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780,deviceScaleFactor:2});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4190/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const sh=async n=>{await new Promise(r=>setTimeout(r,250));await pg.screenshot({path:'/downloads/'+n+'.png',clip:{x:95,y:400,width:200,height:230}})};
await pg.evaluate(()=>{const g=window.__g,S=g.S;g.startRun(12345,0);S.run=true;document.getElementById('hud').classList.remove('hidden');for(let i=0;i<100;i++){S.invul=999;g.upd(1/60)}S.boostT=0;S.pu.shield=0});
// lane change right
const r1=await pg.evaluate(()=>{const g=window.__g,S=g.S;const out=[];g.act.right&&g.act.right();for(let i=0;i<14;i++){S.invul=999;g.upd(1/60);out.push(+window.__lean.rollDeg)}return {out,lane:S.lane,x:+S.x.toFixed(2)}});
console.log('right',JSON.stringify(r1));
await pg.evaluate(()=>{const g=window.__g,S=g.S;S.invul=0;g.upd(0.0001);g.render()});await sh('lean-right');
await pg.evaluate(()=>{const g=window.__g,S=g.S;for(let i=0;i<40;i++){S.invul=999;g.upd(1/60)};g.act.left&&g.act.left();g.act.left&&g.act.left();for(let i=0;i<9;i++){S.invul=999;g.upd(1/60)}});
console.log('left',JSON.stringify(await pg.evaluate(()=>({lean:window.__lean,lane:window.__g.S.lane}))));
await pg.evaluate(()=>{const g=window.__g,S=g.S;S.invul=0;g.upd(0.0001);g.render()});await sh('lean-left');
// slide
await pg.evaluate(()=>{const g=window.__g,S=g.S;for(let i=0;i<60;i++){S.invul=999;g.upd(1/60)};g.act.down();for(let i=0;i<18;i++){S.invul=999;g.upd(1/60)};console.log;S.invul=0;g.upd(0.0001);g.render()});
console.log('slide',JSON.stringify(await pg.evaluate(()=>({lean:window.__lean,slide:window.__g.S.slide}))));await sh('slide-pose');
console.log(errs);await b.close();s.close();
