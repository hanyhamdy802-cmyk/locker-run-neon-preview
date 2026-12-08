import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(fs.readFileSync(p))}catch{r.statusCode=404;r.end()}}).listen(4185);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.setViewport({width:390,height:780});
await pg.goto('http://localhost:4185/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S,LV=[0,1000,2500,5000,8000,12000],out=[];
 for(let L=0;L<6;L++){g.startRun(31+L,L?LV[L]+0:0);S.run=true;const seen=new Map();const s0=S.s;for(let f=0;f<60*12;f++){S.invul=999;g.upd(1/60);if(f%20===0)for(const e of g.entities()){if(e.type==='coin'||e.type==='pu')continue;seen.set(e,e.s)}}
  const arr=[...seen.values()].filter(x=>x>=LV[L]).sort((a,b)=>a-b);out.push({L:L+1,first:arr.length?+(arr[0]-LV[L]).toFixed(1):null,second:arr[1]?+(arr[1]-LV[L]).toFixed(1):null,grace:g.gateStats.grace||0})}
 return out});
console.log(JSON.stringify(r),JSON.stringify(errs));await b.close();s.close();
