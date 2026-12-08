import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4238);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:300,height:600,deviceScaleFactor:1});
await pg.goto('http://localhost:4238/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S,cam=g.camera,V=window.__THREE.Vector3;
 g.startRun(777,0);S.invul=999;S.pu.shield=0;S.boostT=0;
 const out=[];for(const s of [100,200,300]){S.s=s;for(let i=0;i<6;i++)g.step(1/60);
  const f=g.sample(S.s);const la=g.sample(S.s+30);
  out.push({s,fP:f.p.toArray().map(n=>+n.toFixed(1)),fF:f.F.toArray().map(n=>+n.toFixed(2)),laP:la.p.toArray().map(n=>+n.toFixed(1)),aim:S.aimP.toArray().map(n=>+n.toFixed(1)),cp:cam.position.toArray().map(n=>+n.toFixed(1)),fov:+cam.fov.toFixed(1)});}
 return {out,CC:g.CC}});
console.log(JSON.stringify(r));await b.close();srv.close();process.exit(0);
