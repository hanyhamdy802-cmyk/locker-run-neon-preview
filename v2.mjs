import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4196);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();
await pg.setViewport({width:390,height:780,deviceScaleFactor:1});
const errs=[];pg.on('pageerror',e=>errs.push('pageerror:'+e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console:'+m.text())});
await pg.evaluateOnNewDocument(()=>{window.__cbs=[];window.requestAnimationFrame=cb=>{window.__cbs.push(cb);return 1};window.__now=1000;performance.now=()=>window.__now});
await pg.goto('http://localhost:4196/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
if(!(await pg.evaluate(()=>!!window.__rider))){console.log('NO-RIDER '+JSON.stringify(await pg.evaluate(()=>window.__avatar)));await b.close();srv.close();process.exit(1)}
const prep=await pg.evaluate(()=>{const g=window.__g;window.__frame=0;
 window.__tick=(n=1)=>{for(let i=0;i<n;i++){window.__frame++;window.__now+=1000/60;window.__g.step(1/60)}};
 window.__hook=()=>{const g=window.__g;let o=0,c=0;for(const ch of g.chunksRef()){if(ch.im&&!ch.im.__hk){ch.im.__hk=1;ch.im.onBeforeRender=()=>{ch.im.__d=window.__frame}}
  for(const e of ch.ents){if(!e.m||e.m.__hk)continue;e.m.__hk=1;o++;if(e.type==='coin')c++;e.m.traverse(q=>{if(q.isMesh)q.onBeforeRender=function(){e.__d=window.__frame}})}}return{o,c}};
 window.__probe=(lo,hi)=>{const T=window.__THREE,g=window.__g,S=g.S;const fr=new T.Frustum(),pm=new T.Matrix4(),v=new T.Vector3();
  g.camera.updateMatrixWorld();pm.multiplyMatrices(g.camera.projectionMatrix,g.camera.matrixWorldInverse);fr.setFromProjectionMatrix(pm);
  const out={o:0,od:0,c:0,cd:0,nod:0,coinND:0,notInScene:0,notVisible:0,samples:[],firstObs:null,firstCoin:null};
  const chunks=g.chunksRef();const root=chunks.length?chunks[0].grp.parent:null;
  for(const ch of chunks)for(const e of ch.ents){
   const d=e.s-S.s;if(e.type==='coin'){ if(!e.alive)continue; if(d>0&&(out.firstCoin===null||d<out.firstCoin))out.firstCoin=+d.toFixed(1); if(d<lo||d>hi)continue;
     out.c++;const p=e.p.clone().applyMatrix4(ch.grp.matrixWorld);const inf=fr.containsPoint(p);const drawn=!!(ch.im&&ch.im.__d===window.__frame);if(drawn)out.cd++;if(inf&&!drawn)out.coinND++;continue }
   if(e.type==='pu')continue;
   if(d>0&&(out.firstObs===null||d<out.firstObs))out.firstObs=+d.toFixed(1);
   if(d<lo||d>hi)continue;
   out.o++;const p=e.m.getWorldPosition(v.clone());const inf=fr.containsPoint(p);const drawn=e.__d===window.__frame;if(drawn)out.od++;
   let vis=true,q=e.m;while(q){if(!q.visible){vis=false;break}q=q.parent}
   let sc=q2=>0;let r2=e.m;while(r2.parent)r2=r2.parent;const inScene=!!r2.isScene;
   if(!vis)out.notVisible++;if(!inScene)out.notInScene++;
   if(inf&&!drawn){out.nod++;if(out.samples.length<6)out.samples.push({d:+d.toFixed(1),t:e.type,vis,inScene})}
  }
  return out};
 window.__nocull=()=>{let n=0;for(const ch of window.__g.chunksRef())for(const e of ch.ents){if(e.m&&e.m.frustumCulled){e.m.frustumCulled=false;n++}}return n};
 return 'ok'});
const rows=[];
const passA=async()=>{for(const atS of [60,100,140,180]){for(const nosight of [0,1]){
 await pg.evaluate((atS,nosight)=>{const g=window.__g;window.__noSight=!!nosight;g.startRun(1234,atS);const S=g.S;S.invul=999;window.__hook();window.__tick(8)},atS,nosight);
 const p=await pg.evaluate(()=>{const g=window.__g;g.S.invul=999;window.__tick(4);window.__hook();return {s:Math.round(g.S.s),sp:+g.S.speed.toFixed(2),...window.__probe(5,140),gs:JSON.parse(JSON.stringify(g.gateStats))}});
 rows.push({pass:'A',atS,nosight,...p,gate:{removed:p.gs.removed,checked:p.gs.checked,grace:p.gs.grace||0,leadIn:p.gs.leadIn||0,spacingRemoved:p.gs.spacingRemoved||0}});
}}};
await passA();
const before=rows.map(r=>({atS:r.atS,nosight:r.nosight,o:r.o,od:r.od,nod:r.nod,c:r.c,cd:r.cd,coinND:r.coinND,firstObs:r.firstObs,firstCoin:r.firstCoin,removed:r.gate.removed}));
console.log('PASS-A '+JSON.stringify(before));
// cull comparison at 100 m
await pg.evaluate(()=>{const g=window.__g;window.__noSight=false;g.startRun(1234,100);g.S.invul=999;window.__hook();window.__tick(8)});
const p0=await pg.evaluate(()=>{const g=window.__g;g.S.invul=999;window.__tick(4);window.__hook();return window.__probe(5,140)});
const nc=await pg.evaluate(()=>window.__nocull());
const p1=await pg.evaluate(()=>{const g=window.__g;g.S.invul=999;window.__tick(4);window.__hook();return window.__probe(5,140)});
console.log('CULL off='+nc+' before='+JSON.stringify({o:p0.o,od:p0.od,nod:p0.nod})+' after='+JSON.stringify({o:p1.o,od:p1.od,nod:p1.nod}));
// pass B: continuous run, vanish tracking
await pg.evaluate(()=>{const g=window.__g;window.__noSight=false;g.startRun(77777,0);g.S.invul=999;window.__hook();window.__seen={};window.__vanish=[]});
const t0=Date.now();let last=0;
while(Date.now()-t0<32000){
 const r=await pg.evaluate(()=>{const g=window.__g,S=g.S;S.invul=999;window.__tick(10);window.__hook();
  const p=window.__probe(5,120);
  for(const ch of g.chunksRef())for(const e of ch.ents){const d=e.s-S.s;if(d<5||d>120||e.type==='pu')continue;
   const id=e.type==='coin'?('c'+ch.ci+'_'+e.s):('o'+ch.ci+'_'+e.s+e.lane+e.type);
   const drawn=e.type==='coin'?(!!(ch.im&&ch.im.__d===window.__frame)&&e.alive):(e.__d===window.__frame);
   const s=window.__seen[id];if(s&&s.drawn&&!drawn&&d>8)window.__vanish.push({d:+d.toFixed(1),t:e.type});
   window.__seen[id]={drawn}}
  return {s:Math.round(S.s),sp:+S.speed.toFixed(2),lvl:S.level,o:p.o,od:p.od,nod:p.nod,c:p.c,cd:p.cd,coinND:p.coinND,firstObs:p.firstObs,firstCoin:p.firstCoin,van:window.__vanish.length}});
 if(r.s!==last){console.log('B '+JSON.stringify(r));last=r.s}
 if(r.s>160)break;
}
const vans=await pg.evaluate(()=>window.__vanish.slice(0,12));
console.log('VANISH '+JSON.stringify(vans));
console.log('ERRS '+JSON.stringify(errs.slice(0,6)));
// pass C: real iPhone viewport, pixel ratio 3, screenshot at 100 m
const pg2=await b.newPage();await pg2.setViewport({width:390,height:780,deviceScaleFactor:3});
const errs2=[];pg2.on('pageerror',e=>errs2.push('pageerror:'+e.message));
await pg2.evaluateOnNewDocument(()=>{window.__cbs=[];window.requestAnimationFrame=cb=>{window.__cbs.push(cb);return 1};window.__now=1000;performance.now=()=>window.__now});
await pg2.goto('http://localhost:4196/?test=1',{waitUntil:'load'});
await pg2.waitForFunction(()=>window.__g,{timeout:60000});
await pg2.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const info=await pg2.evaluate(()=>{const g=window.__g;g.startRun(1234,100);g.S.invul=999;g.S.pu.shield=0;
 window.__tick=()=>{window.__g.step(1/60)};
 for(let i=0;i<6;i++)window.__tick();
 return {pr:g.renderer.getPixelRatio(),size:[g.renderer.domElement.width,g.renderer.domElement.height],s:Math.round(g.S.s)}});
await pg2.screenshot({path:'/downloads/v2-road-100m.png'});
console.log('SHOT '+JSON.stringify({info,errs2:errs2.slice(0,4)}));
await b.close();srv.close();
