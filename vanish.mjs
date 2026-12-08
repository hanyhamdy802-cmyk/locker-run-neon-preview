import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4192);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4192/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const LV=[0,1000,2500,5000,8000,12000];
for(const L of [0,1,3,4]){
const r=await pg.evaluate((L,LV)=>{const g=window.__g,S=g.S;g.startRun(31337+L,L?LV[L]+60:0);S.run=true;const rec=new Map();const vanish=[];
 const inScene=o=>{while(o){if(o===g.scene)return true;o=o.parent}return false};
 const vis=o=>{while(o){if(o.visible===false)return false;o=o.parent}return true};
 for(let f=0;f<60*20;f++){S.invul=999;g.upd(1/60);if(f%15)continue;
  const live=new Set();
  for(const e of g.entities()){if(e.type==='coin'||e.type==='pu')continue;const d=e.s-S.s;live.add(e);
   const ok=e.m&&inScene(e.m)&&vis(e.m);const r=rec.get(e)||{seenOk:false,lastD:null,flagged:false,type:e.type};
   if(ok){r.seenOk=true;r.lastD=d}
   else if(r.seenOk&&!r.flagged&&d>4){r.flagged=true;vanish.push({how:'hidden',type:e.type,dAtVanish:+d.toFixed(1),s:Math.round(e.s)})}
   rec.set(e,r)}
  for(const [e,r] of rec){if(!live.has(e)&&r.seenOk&&!r.flagged&&r.lastD>4){r.flagged=true;vanish.push({how:'removed',type:r.type,lastD:+r.lastD.toFixed(1)})}}}
 return {L:L+1,tracked:rec.size,vanish:vanish.slice(0,8),n:vanish.length}},L,LV);console.log(JSON.stringify(r))}
console.log(errs);await b.close();s.close();
