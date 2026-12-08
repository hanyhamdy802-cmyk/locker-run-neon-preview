import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4237);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:300,height:600,deviceScaleFactor:1});
await pg.goto('http://localhost:4237/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S,cam=g.camera,V=window.__THREE.Vector3;
 g.startRun(777,0);S.invul=999;S.pu.shield=0;S.boostT=0;
 const pl=g.playerRef();let worst={x:0},maxRoll=0;const rows=[];
 for(let s=20;s<=420;s+=10){S.s=s;for(let i=0;i<4;i++)g.step(1/60);
  pl.updateWorldMatrix(true,false);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  const v=new V();pl.getWorldPosition(v);const nd=v.clone().project(cam);
  const up=new V(0,1,0).applyQuaternion(cam.quaternion);const roll=Math.atan2(up.x,up.y)*180/Math.PI;
  if(Math.abs(nd.x)>Math.abs(worst.x))worst={x:+nd.x.toFixed(3),s};
  if(Math.abs(roll)>maxRoll)maxRoll=Math.abs(roll);
  if(s%100===0){const pp=new V();pl.getWorldPosition(pp);const fw=new V(0,0,-1).applyQuaternion(cam.quaternion);const dir=pp.clone().sub(cam.position).normalize();rows.push({s,x:+nd.x.toFixed(3),roll:+roll.toFixed(2),dot:+fw.dot(dir).toFixed(3),d:+pp.distanceTo(cam.position).toFixed(1)});}
 }
 return {worst,maxRoll:+maxRoll.toFixed(2),rows}});
console.log(JSON.stringify(r));await b.close();srv.close();process.exit(0);
