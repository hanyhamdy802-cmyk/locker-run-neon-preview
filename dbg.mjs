import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4176);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4176/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
console.log(JSON.stringify(await pg.evaluate(()=>{const g=window.__g,S=g.S;g.startRun(12345,0);S.run=true;for(let f=0;f<60*20;f++){S.invul=999;g.upd(1/60)}
 const ents=g.entities();const c={};for(const e of ents)c[e.type]=(c[e.type]||0)+1;return {gs:JSON.stringify(g.gateStats).slice(0,400),n:ents.length,c,s:S.s,run:S.run,over:S.over,first:ents.filter(e=>e.type!=='coin').slice(0,5).map(e=>[e.type,Math.round(e.s),e.lane,e.alive])}})));
console.log(errs);await b.close();s.close();
