import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4249);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:240,height:460});
await pg.goto('http://localhost:4249/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S;const out={};
 // 1) passive run
 g.startRun(777,0);S.invul=0;S.pu.shield=0;S.boostT=0;let n=0;while(!S.over&&S.s<80&&n++<3000)g.step(1/60);
 out.passive={over:S.over,dist:+S.s.toFixed(1)};
 // 2) grounded into a pit
 g.startRun(777,0);S.invul=0;S.pu.shield=0;S.boostT=0;S.s=100;for(let i=0;i<4;i++)g.step(1/60);
 const pits=g.chunksRef().flatMap(c=>c.ents).filter(e=>e.type==='pit'&&e.s>S.s+15).sort((a,b)=>a.s-b.s);
 out.pitCount=pits.length;
 if(pits.length){const e=pits[0];S.s=e.s-7;S.lane=e.lane;S.x=e.lane*2.4;let k=0;while(!S.over&&k++<120)g.step(1/60);
  out.grounded={pitS:+e.s.toFixed(1),over:S.over,dist:+S.s.toFixed(2),gap:+(e.s-e.d/2-S.s).toFixed(2)};
  // 3) jumping the same pit
  g.startRun(777,0);S.invul=0;S.pu.shield=0;S.boostT=0;S.s=100;for(let i=0;i<4;i++)g.step(1/60);
  const p2=g.chunksRef().flatMap(c=>c.ents).filter(e=>e.type==='pit'&&e.s>S.s+15).sort((a,b)=>a.s-b.s)[0];
  S.s=p2.s-9;S.lane=p2.lane;S.x=p2.lane*2.4;for(let i=0;i<2;i++)g.step(1/60);
  S.y=.01;S.vy=10.526316;S.jumped=1;let m=0;while(!S.over&&S.s<p2.s+4&&m++<120)g.step(1/60);
  out.jumped={over:S.over,dist:+S.s.toFixed(1),pitS:+p2.s.toFixed(1),y:+S.y.toFixed(2),
    near:g.chunksRef().flatMap(c=>c.ents).filter(e=>!(e.type==='coin'||e.type==='pu')&&Math.abs(e.s-S.s)<6).map(e=>({t:e.type,s:+e.s.toFixed(1),lane:e.lane,h:e.h}))};}
 return out});
console.log(JSON.stringify(r));await b.close();srv.close();process.exit(0);
