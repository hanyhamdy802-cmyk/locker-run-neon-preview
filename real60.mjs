import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4195);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:160,height:320});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.evaluateOnNewDocument(()=>{window.__cbs=[];window.requestAnimationFrame=cb=>{window.__cbs.push(cb);return 1};window.__now=1000;const pn=performance.now.bind(performance);performance.now=()=>window.__now});
await pg.goto('http://localhost:4195/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
await pg.evaluate(()=>{const g=window.__g,S=g.S;window.__tick=()=>{const cbs=window.__cbs.splice(0);window.__now+=1000/60;for(const c of cbs)c(window.__now)};g.startRun(undefined,0);S.run=true;S.invul=0;window.__log=[];window.__hook=new Set();window.__fr=0});
const T0=Date.now();let tot=0;
while(Date.now()-T0<85000){
 const r=await pg.evaluate(()=>{const T=window.__THREE,g=window.__g,S=g.S;const fr=new T.Frustum(),pm=new T.Matrix4(),v=new T.Vector3();const lg=[];
  for(let i=0;i<30;i++){S.invul=999;window.__tick();window.__fr++;
   for(const c of g.chunksRef()){if(c.im&&!window.__hook.has(c.im)){window.__hook.add(c.im);const im=c.im;im.onBeforeRender=()=>{im.__d=window.__fr}}
    for(const e of c.ents){if(e.type==='coin'||e.type==='pu'||!e.m||window.__hook.has(e.m))continue;window.__hook.add(e.m);e.m.traverse(o=>{if(o.isMesh)o.onBeforeRender=function(){e.__d=window.__fr}})}}}
  g.camera.updateMatrixWorld();pm.multiplyMatrices(g.camera.projectionMatrix,g.camera.matrixWorldInverse);fr.setFromProjectionMatrix(pm);
  let ck=0,cn=0,ok=0,no=0;
  for(const c of g.chunksRef())for(const e of c.ents){const d=e.s-S.s;if(d<6||d>80||e.type==='pu')continue;
   if(e.type==='coin'){if(!e.alive)continue;const p=e.p.clone().applyMatrix4(c.grp.matrixWorld);if(!fr.containsPoint(p))continue;ck++;if(!(c.im&&c.im.__d===window.__fr))cn++}
   else{const p=e.m.getWorldPosition(v.clone());if(!fr.containsPoint(p))continue;ok++;if(e.__d!==window.__fr)no++}}
  return {s:Math.round(S.s),fps:S.fps,prof:S.tierDrops||0,coinsChk:ck,coinsND:cn,obsChk:ok,obsND:no,calls:g.renderer.info.render.calls}});
 console.log(JSON.stringify(r));tot++;if(r.s>260)break}
console.log(errs);await b.close();s.close();
