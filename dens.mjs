import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':p.endsWith('.css')?'text/css':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4256);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:240,height:460});
await pg.goto('http://localhost:4256/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S;const out={};
 for(const [name,at] of [['L1',60],['L6',12100]]){
  g.startRun(777,0);S.invul=999;S.s=at;for(let i=0;i<90;i++)g.step(1/60);
  const seen=new Map();for(let i=0;i<400;i++){g.step(1/60);for(const c of g.chunksRef())for(const e of c.ents){if(e.type==='coin'||e.type==='pu')continue;if(!seen.has(e))seen.set(e,e.s);}}
  const ss=[...seen.values()].sort((a,b)=>a-b).filter(v=>v>at+10&&v<at+380);
  const gaps=[];for(let i=1;i<ss.length;i++)gaps.push(+(ss[i]-ss[i-1]).toFixed(1));
  gaps.sort((a,b)=>a-b);
  out[name]={n:ss.length,span:+(ss[ss.length-1]-ss[0]).toFixed(0),meanGap:+(gaps.reduce((a,b)=>a+b,0)/gaps.length).toFixed(1),median:gaps[Math.floor(gaps.length/2)],max:gaps[gaps.length-1],level:S.level};}
 return out});
console.log(JSON.stringify(r));await b.close();srv.close();process.exit(0);
