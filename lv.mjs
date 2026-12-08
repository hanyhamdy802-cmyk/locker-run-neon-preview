import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4201);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:240,height:480,deviceScaleFactor:1});
const errs=[];pg.on('pageerror',e=>errs.push('pageerror:'+e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console:'+m.text().slice(0,120))});
await pg.goto('http://localhost:4201/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
await pg.evaluate(()=>{window.__frame=0;window.__tick=(n=1)=>{for(let i=0;i<n;i++){window.__frame++;window.__g.step(1/60)}};
 window.__hook=()=>{for(const ch of window.__g.chunksRef()){if(ch.im&&!ch.im.__hk){ch.im.__hk=1;ch.im.onBeforeRender=()=>{ch.im.__d=window.__frame}}for(const e of ch.ents){if(!e.m||e.m.__hk)continue;e.m.__hk=1;e.m.traverse(q=>{if(q.isMesh)q.onBeforeRender=function(){e.__d=window.__frame}})}}}});
const out=[];
for(const [lv,s0] of [[1,1000],[1,1000],[2,2500],[3,5000],[4,8000],[5,12000]]){
 for(const seed of [11,222]){
  const r=await pg.evaluate((s0,seed)=>{const g=window.__g,T=window.__THREE,S=g.S;g.startRun(seed,s0+60);S.invul=999;window.__hook();window.__tick(8);window.__hook();window.__tick(2);
   const fr=new T.Frustum(),pm=new T.Matrix4();g.camera.updateMatrixWorld();pm.multiplyMatrices(g.camera.projectionMatrix,g.camera.matrixWorldInverse);fr.setFromProjectionMatrix(pm);
   let o=0,od=0,c=0,cd=0,first=null,firstAny=null;const v=new T.Vector3();
   for(const ch of g.chunksRef())for(const e of ch.ents){const d=e.s-S.s;if(e.type==='pu')continue;
    if(e.type==='coin'){if(!e.alive||d<5||d>140)continue;if(!fr.containsPoint(e.p.clone().applyMatrix4(ch.grp.matrixWorld)))continue;c++;if(ch.im&&ch.im.__d===window.__frame)cd++;continue}
    if(d>0){if(firstAny===null||d<firstAny)firstAny=d;if(e.lane===0&&(first===null||d<first))first=d}
    if(d<5||d>140)continue;e.m.getWorldPosition(v);if(!fr.containsPoint(v))continue;o++;if(e.__d===window.__frame)od++}
   return {lvl:S.level+1,s:Math.round(S.s),speed:+S.speed.toFixed(2),obsInFrustum:o,obsDrawn:od,coinInFrustum:c,coinDrawn:cd,firstMid:first&&+first.toFixed(1),firstAny:firstAny&&+firstAny.toFixed(1)}},s0,seed);
  out.push({seed,...r});console.log(JSON.stringify({seed,...r}));
 }}
console.log('ERRS '+JSON.stringify(errs.slice(0,8)));
await b.close();srv.close();
