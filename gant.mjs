import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4177);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4177/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
await pg.evaluate(()=>{const g=window.__g;g.startRun(777,0);g.S.run=true;document.getElementById('hud').classList.remove('hidden');});
let n=0;
for(let k=0;k<5;k++){
 const info=await pg.evaluate(()=>{const g=window.__g,S=g.S;for(let f=0;f<60*4;f++){S.invul=999;g.upd(1/60)}g.render();let gant=0;g.scene&&0;return {s:Math.round(S.s)}});
 await pg.screenshot({path:`/tmp/g${k}.png`});console.log(k,info.s);
}
console.log(errs);await b.close();s.close();
