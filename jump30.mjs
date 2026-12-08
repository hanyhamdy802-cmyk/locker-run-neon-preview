import puppeteer from 'puppeteer-core';
import fs from 'fs';
const URL = process.argv[2];
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:280000});
const pg=await b.newPage();
const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
await pg.setCacheEnabled(false);
await pg.goto(URL,{waitUntil:'load',timeout:60000});
const build=await pg.evaluate(()=>[...document.scripts].map(s=>s.src).filter(s=>/main-/.test(s)).join(','));
await pg.waitForFunction(()=>window.__g&&window.__g.S&&window.__startLevel,{timeout:60000,polling:300}).catch(()=>{});
await new Promise(r=>setTimeout(r,1500));
const diag=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,LANE=2.4;
  window.__startLevel(2); g.advance(2402); g.upd(1/60);
  const ents=g.entities();
  const cands=ents.filter(e=>e.type==='block'&&e.s>S.s+8&&e.s<S.s+600).sort((a,b)=>a.s-b.s);
  const h=cands.reduce((a,b)=>b.d<a.d?b:a);
  const info={s:+h.s.toFixed(2),lane:h.lane,d:h.d,h:h.h,lethal:!!h.lethal,high:!!(h.m&&h.m.userData&&h.m.userData.high),type:h.type,y:h.y,slide:h.slide};
  for(const e of ents) if(e!==h && e.d && Math.abs(e.s-h.s)<80) e.s=-99999;
  const hs=h.s;
  S.s=hs-6; S.sBefore=S.s; S.lane=h.lane; S.lx0=h.lane*LANE; S.x=h.lane*LANE; S.lt=99;
  S.y=0; S.vy=0; S.hits=0; S.over=false; S.invul=0; S.slide=0; S.run=true; S.paused=false;
  const ticks=[];
  for(let i=0;i<10;i++){
    S.speed=33.17; g.upd(1/30);
    const ex=h.type==='mover'?h.x:h.lane*LANE;
    ticks.push({s:+S.s.toFixed(2),hs:+h.s.toFixed(2),x:+S.x.toFixed(2),ex:+ex.toFixed(2),y:+S.y.toFixed(2),inList:ents.includes(h),alive:h.s>-9000,hit:S.hits||0,over:!!S.over});
  }
  return {info,ticks};
});
console.log('build='+build);
console.log('L2diag='+JSON.stringify(diag));
// ---- jump a car at 30 fps on this build, from a normal start, no teleport ----
const jump=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,LANE=2.4;
  const R=window.__dbg.renderer, comp=window.__dbg.composer, c=R.domElement;
  R.setPixelRatio(1); R.setSize(412,915,false); comp.setSize(412,915);
  comp.passes[0].camera.aspect=412/915; comp.passes[0].camera.updateProjectionMatrix();
  window.__startLevel(1);
  S.paused=false; S.run=true; S.over=false; S.hits=0; S.invul=0;
  const dt=1/30; let shot=null, jumped=false, over=null, ticks=0, car=null;
  const laneOf=()=>S.lane;
  while(ticks++<1500 && !S.over){
    const ents=g.entities();
    const h=ents.filter(e=>e.type==='block'&&e.s>S.s&&e.s<S.s+40&&e.lane===laneOf()).sort((a,b)=>a.s-b.s)[0];
    const gap=h?h.s-S.s:null;
    if(h && !car) car=h;
    if(h && !jumped && gap<=11 && gap>8){ S.vy=10.53; S.jumped=1; S.coy=9; jumped=true; }
    if(!h && !jumped && ticks%1===0){ /* steer toward a lane that has a hazard ahead */ 
      const any=ents.filter(e=>e.type==='block'&&e.s>S.s+30&&e.s<S.s+120).sort((a,b)=>a.s-b.s)[0];
      if(any && any.lane!==S.lane && S.lt>=99){ S.lane=any.lane; S.lx0=S.x; S.lt=99; }
    }
    g.upd(dt);
    if(jumped && car && Math.abs(S.s-car.s)<car.d/2+0.35 && S.y>1.2 && !shot){
      window.__silhouetteMask(); comp.render();
      shot={data:c.toDataURL('image/jpeg',0.95), s:+S.s.toFixed(1), carS:+car.s.toFixed(1), y:+S.y.toFixed(2), carH:car.h, d:car.d, hits:S.hits||0, over:!!S.over};
      over={hits:S.hits||0, over:!!S.over};
    }
    if(shot && car && Math.abs(S.s-car.s)>6) break;
  }
  return {shot, jumped, ticks, finalHits:S.hits||0, finalOver:!!S.over, s:+S.s.toFixed(1)};
});
if(jump.shot){ fs.writeFileSync('/downloads/shots/jump30.jpg',Buffer.from(jump.shot.data.split(',')[1],'base64')); delete jump.shot.data; }
console.log('jump='+JSON.stringify(jump));
console.log('pageerrors='+JSON.stringify(errs));
b.disconnect();process.exit(0);
