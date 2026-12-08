import puppeteer from 'puppeteer-core';
import fs from 'fs';
const W=309,H=686,FRAMES=360,TICKS=2;
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:300000});
const pg=await b.newPage();
const errs=[]; pg.on('pageerror',e=>errs.push(String(e.message).slice(0,140)));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
await new Promise(r=>setTimeout(r,2500));
const pre=await pg.evaluate(([w,h])=>{ const g=window.__g,S=g.S,comp=window.__dbg.composer,R=window.__dbg.renderer;
  R.setPixelRatio(1); R.setSize(w,h,false); comp.setSize(w,h);
  comp.passes[0].camera.aspect=w/h; comp.passes[0].camera.updateProjectionMatrix(); S.paused=true;
  const movers=[]; for(const k of (window.__entSeen||[])){ const p=k.split('|'); if(p[0]==='mover') movers.push(+p[1]); }
  movers.sort((a,b)=>a-b);
  const target=movers.find(s=>s>140) || 200;
  const step=(n)=>{ for(let i=0;i<n;i++){ S.paused=false; g.upd(1/60); S.paused=true; } };
  let guard=0; while(guard++<9000 && S.s < target-40) step(4);
  window.__frame=(n,keys)=>{ S.paused=false; for(const k of (keys||[])) window.dispatchEvent(new KeyboardEvent('keydown',{key:k}));
    for(let i=0;i<n;i++){ g.upd(1/60); }
    S.paused=true; window.__silhouetteMask(); comp.render();
    return {s:+S.s.toFixed(1), y:+S.y.toFixed(2), sl:+S.slide.toFixed(2), over:!!S.over, img:window.__dbg.renderer.domElement.toDataURL('image/jpeg',0.92)}; };
  return {s:Math.round(S.s), target:Math.round(target), movers:movers.slice(0,6)}; }, [W,H]);
console.log('record starts at s='+pre.s,'target mover s='+pre.target,'movers='+JSON.stringify(pre.movers));
let maxY=0, slideFrames=0, overs=0;
for (let f=0; f<FRAMES; f++) {
  const keys = (f===84||f===85) ? [' '] : (f===186||f===187) ? ['ArrowDown'] : [];
  const r=await pg.evaluate(([n,k])=>window.__frame(n,k), [TICKS, keys]);
  if (r.y>maxY) maxY=r.y;
  if (r.sl>0) slideFrames++;
  if (r.over) overs++;
  fs.writeFileSync('/tmp/frames/f'+String(f).padStart(4,'0')+'.jpg', Buffer.from(r.img.split(',')[1],'base64'));
  if (f%60===0) console.log('frame',f,'s',r.s,'y',r.y,'slide',r.sl,'over',r.over,'errors',errs.length);
}
console.log('DONE frames='+FRAMES,'maxY='+maxY.toFixed(2),'slideFrames='+slideFrames,'over='+overs,'errors='+errs.length,errs.slice(0,2));
b.disconnect();process.exit(0);
