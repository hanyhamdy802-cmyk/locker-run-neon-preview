import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':p.endsWith('.css')?'text/css':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4255);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:240,height:460});
await pg.goto('http://localhost:4255/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S;const runs=[];
 for(let k=0;k<3;k++){g.startRun(777,0);S.invul=999;S.pu.shield=0;S.boostT=0;
  const base=g.speedAt(0);let t=0,frames=0;
  while(S.speed<base*.95&&frames<600){g.step(1/60);t+=1/60;frames++;}
  runs.push({t95:+t.toFixed(2),frames,v:+S.speed.toFixed(2),base:+base.toFixed(2)});}
 return {runs,pr:window.devicePixelRatio,ratio:g.renderer.getPixelRatio()}});
console.log(JSON.stringify(r));await b.close();srv.close();process.exit(0);
