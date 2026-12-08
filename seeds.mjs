import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4194);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4194/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const res=await pg.evaluate(()=>{const g=window.__g,S=g.S;const out=[];
 for(let k=0;k<10;k++){g.startRun(undefined,0);S.run=true;const seed=S.seed;let obs=0,coins=0,cu=0,minObs=1e9,minCoin=1e9;
  for(let f=0;f<60*20&&S.s<300;f++){S.invul=999;g.upd(1/60)}
  for(const e of g.entities()){if(e.s>S.s-300&&e.s<300){if(e.type==='coin'){coins++;minCoin=Math.min(minCoin,e.s)}else if(e.type!=='pu'){obs++;minObs=Math.min(minObs,e.s)}}}
  const chunks=g.chunksRef();out.push({seed,s:Math.round(S.s),obs,coins,minObs:Math.round(minObs),minCoin:Math.round(minCoin),chunks:chunks.length,inScene:chunks.filter(c=>{let o=c.grp;while(o.parent)o=o.parent;return o.isScene}).length,coinIm:chunks.filter(c=>c.im).length})}
 return out});
for(const r of res)console.log(JSON.stringify(r));console.log(errs);await b.close();s.close();
