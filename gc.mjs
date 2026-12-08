import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4179);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});
await pg.goto('http://localhost:4179/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S;g.startRun(777,0);S.run=true;for(let f=0;f<60*62;f++){S.invul=999;g.upd(1/60)}return {s:Math.round(S.s),gs:Object.fromEntries(Object.entries(g.gateStats).filter(([k])=>/gant|towersTried/.test(k)))}});
console.log(JSON.stringify(r));await b.close();s.close();
