import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4187);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});
await pg.goto('http://localhost:4187/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
console.log(JSON.stringify(await pg.evaluate(()=>{const g=window.__g,S=g.S;const o={};for(const L of [0,3,4]){window.__groundStats=[];g.startRun(900+L,[0,1000,2500,5000,8000][L]+60);S.run=true;for(let f=0;f<60*10;f++){S.invul=999;g.upd(1/60)}const a=window.__groundStats;o[L+1]={n:a.length,miss:a.filter(x=>!x.hit).length,maxBefore:Math.max(...a.map(x=>Math.abs(x.beforeCm)))}}return o})));
await b.close();s.close();
