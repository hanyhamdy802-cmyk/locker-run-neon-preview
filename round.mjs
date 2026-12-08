import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4180);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});const errs=[];pg.on('pageerror',e=>errs.push('PE '+e.message));pg.on('console',m=>{if(m.type()==='error'&&!/favicon|404/.test(m.text()))errs.push('CE '+m.text())});
await pg.goto('http://localhost:4180/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const Ls=process.argv.slice(2).map(Number);const LV=[0,1000,2500,5000,8000,12000];
for(const L of Ls){const r=await pg.evaluate((L,st)=>{const g=window.__g,S=g.S;g.startRun(4242+L,st);S.run=true;let bad=0,s0=S.s,t=0;
 for(let f=0;f<60*70;f++){S.invul=999;g.upd(1/60);if(!isFinite(S.s)||!isFinite(g.camera.position.x))bad++;if(S.over){break}}
 return {L:L+1,from:Math.round(s0),to:Math.round(S.s),over:!!S.over,bad,speed:+S.speed.toFixed(2)}},L,L?LV[L]+60:0);
 console.log(JSON.stringify(r));}
console.log('errs',JSON.stringify(errs));await b.close();s.close();
