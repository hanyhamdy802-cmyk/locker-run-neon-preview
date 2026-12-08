import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=4262;
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':p.endsWith('.css')?'text/css':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:240,height:460});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const out=await pg.evaluate(()=>{const g=window.__g,S=g.S,r=[];for(let k=0;k<3;k++){g.startRun(777,0);S.invul=0;S.pu.shield=0;S.boostT=0;for(let i=0;i<90;i++)g.step(1/60);r.push(window.__deckGap);}return r;});
console.log(JSON.stringify(out));await b.close();srv.close();process.exit(0);
