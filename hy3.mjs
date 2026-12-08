import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4224);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:1});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4224/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
await pg.evaluate(()=>{const g=window.__g,S=g.S;g.startRun(4321,20);S.invul=999;S.pu.shield=0;S.boostT=0});
const sample=()=>pg.evaluate(()=>{const g=window.__g,S=g.S,T=window.__THREE;const hb=g.headRef();hb.updateMatrixWorld(true);
 const F=g.sample(S.s).F.clone().normalize();const hq=new T.Quaternion();hb.getWorldQuaternion(hq);
 const w=new T.Vector3(-1,0,0).applyQuaternion(hq).normalize();
 return +(Math.acos(Math.max(-1,Math.min(1,w.dot(F))))*180/Math.PI).toFixed(1)});
const out=[];for(let i=0;i<6;i++){await new Promise(r=>setTimeout(r,400));out.push(await sample())}
console.log('faceAngleDeg',JSON.stringify(out));
await pg.evaluate(()=>{const g=window.__g,T=window.__THREE;const hb=g.headRef();hb.updateMatrixWorld(true);const f=g.sample(g.S.s);const hp=hb.getWorldPosition(new T.Vector3());
 const cam=new T.PerspectiveCamera(38,390/844,.1,100);cam.layers.enable(1);cam.position.copy(hp).addScaledVector(f.F,1.35).addScaledVector(f.U,.12);cam.lookAt(hp);g.renderer.render(g.scene,cam)});
await pg.screenshot({path:'/downloads/face-final.png'});
console.log('ERRS'+JSON.stringify(errs));await b.close();srv.close();
