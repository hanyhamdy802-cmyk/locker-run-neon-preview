import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join(process.env.D||'dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4175);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4175/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const res=await pg.evaluate(()=>{const g=window.__g,S=g.S;const out=[];const LV=[0,1000,2500,5000,8000,12000];
 for(let L=0;L<6;L++){ g.startRun(12345+L, L?LV[L]+60:0); S.run=true;const seen=new Map();const s0=S.s;
  for(let f=0;f<60*18;f++){S.invul=999;g.upd(1/60);if(f%30===0)for(const e of g.entities()){if(e.type==='coin'||e.type==='pu')continue;seen.set(e,[e.type,+e.s.toFixed(1),e.lane]);}}
  const arr=[...seen.values()].filter(x=>x[1]>=s0).sort((a,b)=>a[1]-b[1]);const hi=S.s;const r={L:L+1,lanes:{}};
  for(const k of [-1,0,1]){const l=arr.filter(x=>x[2]===k||x[2]===undefined||x[0]==='mover').map(x=>x[1]);const gaps=[];for(let i=1;i<l.length;i++)gaps.push(l[i]-l[i-1]);
   r.lanes[k]={n:l.length,first:l.length?+(l[0]-s0).toFixed(0):null,avg:gaps.length?+(gaps.reduce((a,b)=>a+b)/gaps.length).toFixed(0):null,min:gaps.length?+Math.min(...gaps).toFixed(0):null,max:gaps.length?+Math.max(...gaps).toFixed(0):null,lt25:gaps.filter(x=>x<25).length,gt70:gaps.filter(x=>x>70).length};}
  out.push(r);}
 return out;});
console.log(JSON.stringify(res));console.log('errs',errs);await b.close();s.close();
