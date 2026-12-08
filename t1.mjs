import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4198);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780,deviceScaleFactor:1});
const errs=[];pg.on('pageerror',e=>errs.push('pageerror:'+e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console:'+m.text().slice(0,160))});
await pg.goto('http://localhost:4198/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
if(!(await pg.evaluate(()=>!!window.__rider))){console.log('NO-RIDER '+JSON.stringify(await pg.evaluate(()=>window.__avatar)));await b.close();srv.close();process.exit(1)}
await pg.evaluate(()=>{window.__frame=0;window.__tick=(n=1)=>{for(let i=0;i<n;i++){window.__frame++;window.__g.step(1/60)}}});
// 1. speed table
const sp=await pg.evaluate(()=>{const g=window.__g;const o={};for(const d of [0,500,999,1000,1500,2499,2500,4000,4999,5000,6500,7999,8000,10000,11999,12000,13500,15000])o[d]=+g.speedAt(d).toFixed(2);return o});
console.log('SPEED '+JSON.stringify(sp));
// 2. lane change timing + roll
const lc=await pg.evaluate(()=>{const g=window.__g;g.startRun(1234,100);const S=g.S;S.invul=999;window.__tick(6);
 g.act.left();const rows=[];let done=-1;
 for(let i=0;i<30;i++){window.__tick(1);rows.push([+(i+1)/60,+S.lt.toFixed(3),+S.x.toFixed(2),window.__lean.rollDeg]);if(done<0&&Math.abs(S.x-(-2.4))<.01)done=(i+1)/60}
 const maxRoll=Math.max(...rows.map(r=>Math.abs(r[3])));return {done,x:-2.4,rollAtEnd:rows[rows.length-1][3],maxRoll:+maxRoll.toFixed(1),first6:rows.slice(0,6)}});
console.log('LANE '+JSON.stringify(lc));
// 3. slide: hitbox + standing dies / sliding passes on a high gate
const sl=await pg.evaluate(()=>{const g=window.__g,S=g.S,T=window.__THREE;
 const fake=(h)=>{const m=new T.Group();m.userData.high=1;const e={type:'block',s:S.s+8,lane:S.lane,h:2.0,d:.6,m,alive:true};g.entities().push(e);return e};
 g.startRun(1234,100);S.invul=0;S.slide=0;const e1=fake();const effStand=window.__effH;
 let n=0;while(n++<300&&!S.over)window.__tick(1);const stand={over:S.over,s:Math.round(S.s),gate:Math.round(e1.s),effH:effStand};
 g.startRun(1234,100);S.invul=0;g.act.down();const effSlide=window.__effH;const e2=fake();let passes=false;n=0;
 while(n++<300&&!S.over){if(S.slide<=0&&S.slideCd<=0)g.act.down();window.__tick(1);if(S.s>e2.s+2){passes=true;break}}
 return {stand,slide:{over:S.over,passes,s:Math.round(S.s),gate:Math.round(e2.s),effH:effSlide},cfg:{slide:g.GameConfig.slideDuration,cd:g.GameConfig.slideCooldown}}});
console.log('SLIDE '+JSON.stringify(sl));
// 4. head yaw
const hd=await pg.evaluate(()=>{const g=window.__g,T=window.__THREE;g.startRun(1234,100);const S=g.S;S.invul=999;window.__tick(8);
 const bone=g.headRef();if(!bone)return{err:'no neck bone'};const f=g.sample(S.s);const out={bone:bone.name};
 for(const v of [0,-0.8]){window.__headYaw=v;window.__tick(3);const q=new T.Quaternion();bone.getWorldQuaternion(q);
  const z=new T.Vector3(0,0,1).applyQuaternion(q),zn=z.clone().negate();
  const ang=a=>+(Math.atan2(a.clone().cross(f.F).dot(f.U),a.dot(f.F))*57.2958).toFixed(1);
  out['yaw'+v]={pZ:ang(z),mZ:ang(zn)}}
 return out});
console.log('HEAD '+JSON.stringify(hd));
// 5. obstacle world sizes
const sz=await pg.evaluate(()=>{const g=window.__g,T=window.__THREE;const out=[];
 for(let v=0;v<6;v++){const o=g.OB.make(v);const b=new T.Box3().setFromObject(o.m);const s=new T.Vector3();b.getSize(s);
  out.push({v,h:o.h,d:o.d,W:+s.x.toFixed(2),H:+s.y.toFixed(2),D:+s.z.toFixed(2),laneFrac:+(s.x/2.4*100).toFixed(0)})}
 return {lane:2.4,playerH:g.RIDER_H,list:out}});
console.log('SIZES '+JSON.stringify(sz));
// 6. drawn / frustum probe at three positions, sight gate on vs off
const probe=async()=>pg.evaluate(()=>{const T=window.__THREE,g=window.__g,S=g.S;const fr=new T.Frustum(),pm=new T.Matrix4(),v=new T.Vector3();
 g.camera.updateMatrixWorld();pm.multiplyMatrices(g.camera.projectionMatrix,g.camera.matrixWorldInverse);fr.setFromProjectionMatrix(pm);
 const o={o:0,od:0,c:0,cd:0,nod:0,cnod:0,firstObs:{'-1':null,'0':null,'1':null},firstCoin:null};
 for(const ch of g.chunksRef())for(const e of ch.ents){const d=e.s-S.s;
  if(e.type==='coin'){if(!e.alive)continue;if(d>0&&(o.firstCoin===null||d<o.firstCoin))o.firstCoin=+d.toFixed(1);if(d<5||d>140)continue;
   o.c++;const drawn=!!(ch.im&&ch.im.__d===window.__frame);if(drawn)o.cd++;else{const p=e.p.clone().applyMatrix4(ch.grp.matrixWorld);if(fr.containsPoint(p))o.cnod++}continue}
  if(e.type==='pu')continue;
  if(d>0){const L=String(e.lane);if(o.firstObs[L]===null||d<o.firstObs[L])o.firstObs[L]=+d.toFixed(1)}
  if(d<5||d>140)continue;o.o++;if(e.__d===window.__frame)o.od++;else{o.nod++}}
 return o});
const pr=[];
for(const atS of [60,100,140]){for(const ns of [0,1]){
 await pg.evaluate((a,n)=>{const g=window.__g;window.__noSight=!!n;g.startRun(4321,a);g.S.invul=999;window.__tick(6)},atS,ns);
 const p=await probe();pr.push({atS,ns,...p})}}
console.log('PROBE '+JSON.stringify(pr));
const gs=await pg.evaluate(()=>{const g=window.__g;return {removed:g.gateStats.removed,checked:g.gateStats.checked,grace:g.gateStats.grace||0,leadIn:g.gateStats.leadIn||0,spacing:g.gateStats.spacingRemoved||0,gapFilled:g.gateStats.gapFilled||0}});
console.log('GATES '+JSON.stringify(gs));
console.log('ERRS '+JSON.stringify(errs.slice(0,6)));
await b.close();srv.close();
