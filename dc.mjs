import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4184);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});
await pg.goto('http://localhost:4184/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const LV=[0,1000,2500,5000,8000,12000];
for(const L of [0,1,3,4,5]){const r=await pg.evaluate(async(L,LV)=>{const g=window.__g,S=g.S;g.startRun(12345+L,L?LV[L]+60:0);S.run=true;S.invul=999;const out=[];for(let k=0;k<4;k++){for(let i=0;i<150;i++)g.upd(1/60);await new Promise(r=>setTimeout(r,250));const i=g.renderer.info.render;out.push([i.calls,i.triangles])}return out},L,LV);console.log('L'+(L+1),JSON.stringify(r))}
await b.close();s.close();
