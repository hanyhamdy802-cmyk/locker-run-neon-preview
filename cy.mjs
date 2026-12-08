import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4204);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:200,height:400});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4204/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S;const out={};
 for(const delay of [0.05,0.08,0.12]){g.startRun(7,100);S.invul=999;g.entities().length=0;for(let i=0;i<4;i++)g.step(1/60);
  S.y=.4;S.vy=-1;S.coy=0;S.jumped=0; // walked off an edge: airborne, never jumped
  const n=Math.round(delay*60);for(let i=0;i<n;i++)g.step(1/60);
  const vy0=S.vy;g.act.jump();out['delay'+delay]={vyBefore:+vy0.toFixed(2),vyAfter:+S.vy.toFixed(2),jumped:S.vy>9}}
 g.startRun(7,100);S.invul=999;for(let i=0;i<4;i++)g.step(1/60);g.act.jump();let apex=0;for(let i=0;i<60;i++){g.step(1/60);apex=Math.max(apex,S.y)}out.apex=+apex.toFixed(2);out.v0=g.GameConfig.jumpVelocity;
 g.startRun(7,100);S.invul=999;g.entities().length=0;S.t=5;out.moverT=S.t;return out});
console.log(JSON.stringify(r),errs);await b.close();srv.close();
