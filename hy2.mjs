import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4223);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:1});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4223/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const out=await pg.evaluate(()=>{const g=window.__g,S=g.S,T=window.__THREE;g.startRun(4321,20);S.invul=999;for(let i=0;i<6;i++)g.step(1/60);
 const hb=g.headRef(),mx=window.__rider.mixer;mx.setTime(0);mx.update(0);hb.updateMatrixWorld(true);
 const f=g.sample(S.s);const F=f.F.clone().normalize();const base=hb.quaternion.clone();
 const q=new T.Quaternion(),hq=new T.Quaternion();
 const ang=(v)=>{const w=v.clone().applyQuaternion(hq).normalize();return Math.acos(Math.max(-1,Math.min(1,w.dot(F))))*180/Math.PI};
 const res={};
 for(const [name,ax] of [['+Z',new T.Vector3(0,0,1)],['-X',new T.Vector3(-1,0,0)],['+X',new T.Vector3(1,0,0)]]){
   let best={deg:0,a:999};for(let d=-180;d<=180;d+=2){q.setFromAxisAngle(new T.Vector3(0,1,0),d*Math.PI/180);hb.quaternion.copy(base).multiply(q);hb.updateMatrixWorld(true);hb.getWorldQuaternion(hq);const a=ang(ax);if(a<best.a)best={deg:d,a:+a.toFixed(1)}}
   res[name]=best}
 hb.quaternion.copy(base);hb.updateMatrixWorld(true);return res});
console.log(JSON.stringify(out));
const shot=async(name,deg)=>{await pg.evaluate(`(()=>{const g=window.__g,T=window.__THREE;const hb=g.headRef(),mx=window.__rider.mixer;mx.setTime(0);mx.update(0);
 const base=hb.quaternion.clone();const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),${deg}*Math.PI/180);hb.quaternion.copy(base).multiply(q);hb.updateMatrixWorld(true);
 const f=g.sample(g.S.s);const hp=hb.getWorldPosition(new T.Vector3());
 const cam=new T.PerspectiveCamera(38,390/844,.1,100);cam.layers.enable(1);cam.position.copy(hp).addScaledVector(f.F,1.35).addScaledVector(f.U,.12);cam.lookAt(hp);g.renderer.render(g.scene,cam)})()`);
 await pg.screenshot({path:'/downloads/'+name});};
await shot('face-z.png',out['+Z'].deg);
await shot('face-nx.png',out['-X'].deg);
console.log('ERRS'+JSON.stringify(errs));await b.close();srv.close();
