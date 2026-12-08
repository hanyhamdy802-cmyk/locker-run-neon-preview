import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4221);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:1});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4221/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
await pg.evaluate(()=>{const g=window.__g,S=g.S;g.startRun(4321,20);S.invul=999;S.pu.shield=0;S.boostT=0;for(let i=0;i<10;i++)g.step(1/60)});
await new Promise(r=>setTimeout(r,1500)); // let the real animation loop run so the in-code head yaw is applied
const top=async(name,extra)=>{await pg.evaluate(`(()=>{const g=window.__g,T=window.__THREE;const hb=g.headRef();${extra||''}hb.updateMatrixWorld(true);const f=g.sample(g.S.s);
 const pl=g.playerRef();const base=pl.position.clone().addScaledVector(f.U,1.0);
 const cam=new T.PerspectiveCamera(60,390/844,.1,100);cam.layers.enable(1);cam.position.copy(base).addScaledVector(f.U,2.6);cam.up.copy(f.F.clone().negate());cam.lookAt(base);g.renderer.render(g.scene,cam)})()`);
 await pg.screenshot({path:'/downloads/'+name});};
await top('t-live.png',''); // as the game code leaves it
await top('t-live-p90.png','hb.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2));');
console.log('ERRS'+JSON.stringify(errs));await b.close();srv.close();
