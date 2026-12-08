import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4234);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:300,height:600,deviceScaleFactor:1});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4234/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const r=await pg.evaluate(()=>{const out=[];const g=window.__g,S=g.S;
 for (const seed of [777,1,2,3,4]) {
  g.startRun(seed,0);S.invul=0;S.pu.shield=0;S.boostT=0;
  let n=0;while(!S.over&&S.s<70&&n++<3000)g.step(1/60);
  const es=g.chunksRef().flatMap(c=>c.ents).filter(e=>!(e.type==='coin'||e.type==='pu')).sort((a,b)=>a.s-b.s);
  out.push({seed,over:S.over,dist:+S.s.toFixed(2),first:es[0]?{t:es[0].type,s:+es[0].s.toFixed(1),lane:es[0].lane}:null});
 }
 return out});
console.log(JSON.stringify(r));
console.log('ERRS'+JSON.stringify(errs));await b.close();srv.close();
