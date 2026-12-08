import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4248);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:240,height:460});
await pg.goto('http://localhost:4248/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S;g.startRun(777,0);S.invul=999;S.pu.shield=0;S.boostT=0;
 const seen=new Map();let n=0;
 while(S.s<360&&n++<3000){g.step(1/60);for(const c of g.chunksRef())for(const e of c.ents){if(e.type==='coin'||e.type==='pu')continue;if(!seen.has(e))seen.set(e,1);}}
 const t={};for(const e of seen.keys())t[e.type]=(t[e.type]||0)+1;
 return {types:t,kinds:Object.keys(t).length,dist:Math.round(S.s),total:seen.size}});
console.log(JSON.stringify(r));await b.close();srv.close();process.exit(0);
