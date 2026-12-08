import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4205);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:1});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4205/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
// clean jump: remove all obstacle meshes and shield bubble
await pg.evaluate(()=>{const g=window.__g,S=g.S;g.startRun(4321,100);S.invul=0;S.pu.shield=0;S.boostT=0;
 for(const ch of g.chunksRef())for(const e of ch.ents){if(e.type!=='coin'&&e.m){e.m.visible=false;e.s=-9999}}g.entities().length=0;for(let i=0;i<6;i++)g.step(1/60);
 g.act.jump();for(let i=0;i<18;i++)g.step(1/60);window.__y=S.y});
console.log('y',await pg.evaluate(()=>window.__y));
await pg.screenshot({path:'/downloads/q-jump-clean.png'});
// obstacle shot: 5 types
await pg.evaluate(()=>{const g=window.__g,S=g.S;g.startRun(4321,100);S.invul=999;for(let i=0;i<6;i++)g.step(1/60)});
await pg.screenshot({path:'/downloads/q-obstacles.png'});
console.log(JSON.stringify(errs));await b.close();srv.close();
