import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4200);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2});
const errs=[];pg.on('pageerror',e=>errs.push('pageerror:'+e.message));
await pg.goto('http://localhost:4200/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
await pg.evaluate(()=>{window.__tick=(n=1)=>{for(let i=0;i<n;i++)window.__g.step(1/60)}});
for(const [name,atS] of [['t3-30m',30],['t3-100m',100]]){
 await pg.evaluate((a)=>{const g=window.__g;g.startRun(4321,a);const S=g.S;S.invul=999;S.pu.shield=0;S.boostT=0;window.__tick(10)},atS);
 await pg.screenshot({path:'/downloads/'+name+'.png'});
}
console.log('SHOT ok errs='+JSON.stringify(errs.slice(0,4)));
await b.close();srv.close();
