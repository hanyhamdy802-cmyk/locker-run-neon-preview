import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4181);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});
await pg.goto('http://localhost:4181/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
await pg.evaluate(()=>{document.getElementById('hud').classList.remove('hidden');});
const R={1:[0,200,300],2:[1060,1100,1300],3:[2560,2600,2900],4:[5060,5100,5400],5:[8060,8100,8400],6:[12060,12100,12500]};
for(const L of process.argv.slice(2).map(Number)){const [st,lo,hi]=R[L];
 const info=await pg.evaluate((L,st,lo,hi)=>{const g=window.__g,S=g.S;g.startRun(900+L,st);S.run=true;let ok=0,got=0;
  for(let f=0;f<60*90&&S.s<hi;f++){S.invul=999;g.upd(1/60);if(S.s>=lo&&f%20===0){const near=g.entities().filter(e=>e.type!=='coin'&&e.type!=='pu'&&e.s-S.s>10&&e.s-S.s<40).length;if(near>=2){got=near;break}}}
  S.invul=0;S.boostT=0;S.pu.shield=0;g.upd(0.0001);g.render();return {L,s:Math.round(S.s),near:got}},L,st,lo,hi);
 await pg.screenshot({path:`/downloads/show-L${L}.png`});console.log(JSON.stringify(info));}
await b.close();s.close();
