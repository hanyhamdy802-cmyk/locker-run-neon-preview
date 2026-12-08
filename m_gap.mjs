import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=4261;
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':p.endsWith('.css')?'text/css':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:240,height:460});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const out=await pg.evaluate((L0,L1)=>{const g=window.__g,S=g.S,LV=[0,1000,2500,5000,8000,12000],rows=[];
 for(let L=L0;L<L1;L++){const a=LV[L],b=L<5?LV[L+1]:15000,span=b-a;
  g.startRun(777,0);S.invul=999;S.s=a+4;for(let i=0;i<40;i++)g.step(1/60);
  for(const [nm,f0,f1] of [['first20',0,.2],['middle',.4,.6],['last20',.8,1]]){
   const at=a+span*f0+4, end=a+span*f1-4;S.s=at;S.invul=999;for(let i=0;i<40;i++)g.step(1/60);
   const seen=new Map();let n=0;
   while(S.s<end&&n<420){g.step(1/60);n++;for(const c of g.chunksRef())for(const e of c.ents){if(e.type==='coin'||e.type==='pu')continue;if(!seen.has(e))seen.set(e,{s:e.s,t:e.type});}}
   const vals=[...seen.values()].filter(v=>v.s>at&&v.s<end); const ss=vals.map(v=>v.s).sort((x,y)=>x-y);
   const gaps=[];for(let i=1;i<ss.length;i++)gaps.push(ss[i]-ss[i-1]);
   const types=[...new Set(vals.map(v=>v.t))].sort();
   gaps.sort((x,y)=>x-y);
   rows.push({L:L+1,band:nm,n:ss.length,mean:+(gaps.reduce((x,y)=>x+y,0)/(gaps.length||1)).toFixed(1),med:gaps.length?+gaps[Math.floor(gaps.length/2)].toFixed(1):0,types:types.length,list:types.join('/')});}}
 return rows},+(process.argv[2]||0),+(process.argv[3]||3));
console.log(JSON.stringify(out));await b.close();srv.close();process.exit(0);
