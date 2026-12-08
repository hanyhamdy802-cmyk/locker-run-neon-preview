import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4218);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:1});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4218/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S;const out=[];
 for(const sd of [777,4321,12345]){g.startRun(sd,0);S.invul=999;let guard=0;while(S.s<300&&guard++<6000)g.step(1/60);
  out.push({seed:sd,coins:S.coins,dist:+(S.s|0),level:S.level})}
 g.startRun(777,0);S.invul=999;let gu=0;while(S.s<42&&gu++<3000)g.step(1/60);g.render();
 return {runs:out,at:+(S.s.toFixed(1)),coinsNow:S.coins}});
console.log(JSON.stringify(r));
await pg.screenshot({path:'/downloads/r-early.png'});
console.log('ERRS'+JSON.stringify(errs));await b.close();srv.close();
