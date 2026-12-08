import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4247);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:260,height:500});
await pg.goto('http://localhost:4247/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S;const out={};
 for(const at of [0,12000]){g.startRun(777,0);S.invul=999;S.s=at;for(let i=0;i<8;i++)g.step(1/60);
  const seen={};const ids=new Set();
  for(const c of g.chunksRef())for(const e of c.ents){if(e.type==='coin'||e.type==='pu')continue;if(ids.has(e))continue;ids.add(e);seen[e.type]=(seen[e.type]||0)+1;}
  out['at'+at]={level:S.level,types:seen};}
 return out});
console.log(JSON.stringify(r));await b.close();srv.close();process.exit(0);
