import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4199);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2});
const errs=[];pg.on('pageerror',e=>errs.push('pageerror:'+e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console:'+m.text().slice(0,160))});
await pg.goto('http://localhost:4199/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
if(!(await pg.evaluate(()=>!!window.__rider))){console.log('NO-RIDER');await b.close();srv.close();process.exit(1)}
await pg.evaluate(()=>{window.__frame=0;
 window.__tick=(n=1)=>{for(let i=0;i<n;i++){window.__frame++;window.__g.step(1/60)}};
 window.__hook=()=>{const g=window.__g;for(const ch of g.chunksRef()){if(ch.im&&!ch.im.__hk){ch.im.__hk=1;ch.im.onBeforeRender=()=>{ch.im.__d=window.__frame}}
  for(const e of ch.ents){if(!e.m||e.m.__hk)continue;e.m.__hk=1;e.m.traverse(q=>{if(q.isMesh)q.onBeforeRender=function(){e.__d=window.__frame}})}}};
 window.__probe=(lo,hi)=>{const T=window.__THREE,g=window.__g,S=g.S;const fr=new T.Frustum(),pm=new T.Matrix4(),v=new T.Vector3();
  g.camera.updateMatrixWorld();pm.multiplyMatrices(g.camera.projectionMatrix,g.camera.matrixWorldInverse);fr.setFromProjectionMatrix(pm);
  const o={o:0,od:0,oinf:0,c:0,cd:0,cinf:0,nod:0,cnod:0,firstObs:{'-1':null,'0':null,'1':null},firstCoin:null};
  for(const ch of g.chunksRef())for(const e of ch.ents){const d=e.s-S.s;
   if(e.type==='coin'){if(!e.alive)continue;if(d>0&&(o.firstCoin===null||d<o.firstCoin))o.firstCoin=+d.toFixed(1);if(d<lo||d>hi)continue;
    o.c++;const p=e.p.clone().applyMatrix4(ch.grp.matrixWorld);const inf=fr.containsPoint(p);if(inf)o.cinf++;const drawn=!!(ch.im&&ch.im.__d===window.__frame);if(drawn)o.cd++;else if(inf)o.cnod++;continue}
   if(e.type==='pu')continue;
   if(d>0){const L=String(e.lane);if(o.firstObs[L]===null||d<o.firstObs[L])o.firstObs[L]=+d.toFixed(1)}
   if(d<lo||d>hi)continue;o.o++;const p=e.m.getWorldPosition(v.clone());const inf=fr.containsPoint(p);if(inf)o.oinf++;
   if(e.__d===window.__frame)o.od++;else if(inf)o.nod++}
  return o}});
// head yaw relative to the torso
const hd=await pg.evaluate(()=>{const g=window.__g,T=window.__THREE;g.startRun(1234,100);const S=g.S;S.invul=999;window.__tick(10);
 let spine=null,head=null;g.playerRef().traverse(o=>{if(o.isBone&&o.name.endsWith('Spine2'))spine=o;if(o.isBone&&o.name.endsWith('Head'))head=o});
 if(!spine||!head)return{err:'bones'};const out={spine:spine.name,head:head.name};
 for(const v of [0,-0.8]){window.__headYaw=v;window.__tick(3);
  const qs=new T.Quaternion(),qh=new T.Quaternion();spine.getWorldQuaternion(qs);head.getWorldQuaternion(qh);
  const rel=qs.clone().invert().multiply(qh);const e=new T.Euler().setFromQuaternion(rel,'YXZ');
  const zs=new T.Vector3(0,0,1).applyQuaternion(qs),zh=new T.Vector3(0,0,1).applyQuaternion(qh);
  const a=Math.atan2(zh.clone().cross(zs).dot(new T.Vector3(0,1,0)),zh.dot(zs))*57.2958;
  out['yaw'+v]={twistY:+ (e.y*57.2958).toFixed(1),zAngle:+a.toFixed(1)}}
 return out});
console.log('HEAD '+JSON.stringify(hd));
// roll during a lane change
const lc=await pg.evaluate(()=>{const g=window.__g;window.__headYaw=0;g.startRun(1234,100);const S=g.S;S.invul=999;window.__tick(8);
 g.act.left();const rows=[];let done=-1;for(let i=0;i<26;i++){window.__tick(1);rows.push(window.__lean.rollDeg);if(done<0&&Math.abs(S.x+2.4)<.01)done=(i+1)/60}
 return {laneChangeDone:done,maxRoll:Math.max(...rows.map(Math.abs)),rollAtHalf:rows[8],last:rows[rows.length-1]}});
console.log('LEAN '+JSON.stringify(lc));
// slide collision, real track entities cleared so only the injected gate is there
const sl=await pg.evaluate(()=>{const g=window.__g,T=window.__THREE;const S=g.S;
 const gate=(h)=>{const m=new T.Group();m.userData.high=1;const e={type:'block',s:S.s+8,lane:S.lane,h:2.0,d:.6,m,alive:true};g.entities().push(e);return e};
 g.startRun(1234,100);S.invul=0;window.__tick(3);g.entities().length=0;S.slide=0;const e1=gate();window.__tick(1);const effStand=window.__effH;
 let n=0;while(n++<300&&!S.over)window.__tick(1);const stand={over:S.over,s:Math.round(S.s),gate:Math.round(e1.s),effH:effStand};
 g.startRun(1234,100);S.invul=0;window.__tick(3);g.entities().length=0;g.act.down();const e2=gate();window.__tick(1);const effSlide=window.__effH;
 let passes=false;n=0;while(n++<300&&!S.over){if(S.slide<=0&&S.slideCd<=0)g.act.down();window.__tick(1);if(S.s>e2.s+2){passes=true;break}}
 return {stand,slide:{over:S.over,passes,s:Math.round(S.s),gate:Math.round(e2.s),effH:effSlide},cfg:{slide:g.GameConfig.slideDuration,cd:g.GameConfig.slideCooldown}}});
console.log('SLIDE '+JSON.stringify(sl));
// drawn probe with hooks, sight gate on/off
const pr=[];
for(const atS of [40,100,160]){for(const ns of [0,1]){
 await pg.evaluate((a,n)=>{const g=window.__g;window.__noSight=!!n;g.startRun(4321,a);g.S.invul=999;window.__hook();window.__tick(6);window.__hook()},atS,ns);
 pr.push({atS,ns,...await pg.evaluate(()=>window.__probe(5,140))})}}
console.log('PROBE '+JSON.stringify(pr));
console.log('GATES '+JSON.stringify(await pg.evaluate(()=>{const g=window.__g;return {removed:g.gateStats.removed,checked:g.gateStats.checked,grace:g.gateStats.grace||0,leadIn:g.gateStats.leadIn||0}})));
// screenshots
for(const [name,atS] of [['t2-30m',30],['t2-100m',100],['t2-160m',160]]){
 await pg.evaluate((a)=>{const g=window.__g;window.__noSight=false;g.startRun(4321,a);const S=g.S;S.invul=999;S.pu.shield=0;S.boostT=0;window.__tick(10)},atS);
 await pg.screenshot({path:'/downloads/'+name+'.png'});
}
console.log('SHOT done errs='+JSON.stringify(errs.slice(0,5)));
await b.close();srv.close();
