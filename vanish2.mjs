import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4193);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4193/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const LV=[0,1000,2500,5000,8000,12000];
for(const L of [0,1,3,4]){
const r=await pg.evaluate((L,LV)=>{const T=window.__THREE,g=window.__g,S=g.S;g.startRun(31337+L,L?LV[L]+60:0);S.run=true;
 let frame=0;const stats={};const viol=[];const hooked=new Set();
 const fr=new T.Frustum(),pm=new T.Matrix4(),v=new T.Vector3();
 for(let f=0;f<60*20;f++){S.invul=999;g.upd(1/60);frame++;
  for(const c of g.chunksRef()){if(c.im&&!hooked.has(c.im)){hooked.add(c.im);const im=c.im;im.onBeforeRender=()=>{im.__d=frame}}}
  for(const e of g.entities()){if(e.type==='coin'||e.type==='pu'||!e.m||hooked.has(e.m))continue;hooked.add(e.m);e.m.traverse(o=>{if(o.isMesh){const old=o.onBeforeRender;o.onBeforeRender=function(){e.__d=frame}}})}
  g.render&&g.render();
  if(f%10)continue;
  g.camera.updateMatrixWorld();pm.multiplyMatrices(g.camera.projectionMatrix,g.camera.matrixWorldInverse);fr.setFromProjectionMatrix(pm);
  for(const c of g.chunksRef()){
   for(const e of c.ents){const d=e.s-S.s;if(d<6||d>70||e.type==='pu')continue;
    let alive=e.type==='coin'?e.alive:true;if(!alive)continue;
    let pos=e.type==='coin'?e.p.clone().applyMatrix4(c.grp.matrixWorld):(e.m.getWorldPosition(v.clone()));
    if(!fr.containsPoint(pos))continue;
    const k=e.type==='coin'?'coin':'obs';const st=stats[k]=stats[k]||{checked:0,notDrawn:0};st.checked++;
    const drawn=e.type==='coin'?(c.im&&c.im.__d===frame):(e.__d===frame);
    if(!drawn){st.notDrawn++;if(viol.length<6)viol.push({k,type:e.type,d:+d.toFixed(1),frame:f})}}}}
 return {L:L+1,stats,viol}},L,LV);console.log(JSON.stringify(r))}
console.log(errs);await b.close();s.close();
