import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4246);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:260,height:500});
await pg.goto('http://localhost:4246/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S;const out={};
 for(const lvl of [0,5]){g.startRun(777,lvl);S.invul=999;const seen={};
  for(let i=0;i<600;i++){g.step(1/60);for(const c of g.chunksRef())for(const e of c.ents){if(['coin','pu'].includes(e.type))continue;seen[e.type]=(seen[e.type]||0)+1;}}
  out['L'+(lvl+1)]={types:seen,dist:Math.round(S.s),level:S.level};}
 return out});
console.log(JSON.stringify(r));await b.close();srv.close();process.exit(0);
