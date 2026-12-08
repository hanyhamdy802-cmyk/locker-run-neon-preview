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
await pg.evaluate(([w,h])=>{ const R=window.__dbg.renderer, comp=window.__dbg.composer;
  R.setPixelRatio(1); R.setSize(w,h,false); comp.setSize(w,h);
  comp.passes[0].camera.aspect=w/h; comp.passes[0].camera.updateProjectionMatrix();
  window.__g.S.paused=true; }, [W,H]);
await pg.evaluate(()=>{ window.__frame=(n)=>{ const g=window.__g,S=g.S,c=window.__dbg.renderer.domElement,comp=window.__dbg.composer;
  for(let i=0;i<n;i++){ S.paused=false; g.upd(1/60); S.paused=true; }
  window.__silhouetteMask(); comp.render(); return {s:+S.s.toFixed(1), y:+S.y.toFixed(2), img:c.toDataURL('image/jpeg',0.92)}; }; });
let jumpSent=false, slideSent=false;
for (let f=0; f<FRAMES; f++) {
  const t=f/30;
  if (!jumpSent && t>=3.2) { await pg.keyboard.press('Space'); jumpSent=true; }
  if (!slideSent && t>=6.2) { await pg.keyboard.down('ArrowDown'); slideSent=true; }
  if (slideSent && t>=7.0) await pg.keyboard.up('ArrowDown');
  const r=await pg.evaluate((n)=>window.__frame(n), TICKS);
  fs.writeFileSync('/tmp/frames/f'+String(f).padStart(4,'0')+'.jpg', Buffer.from(r.img.split(',')[1],'base64'));
  if (f%60===0) console.log('frame',f,'t',t.toFixed(1),'s',r.s,'y',r.y,'errors',errs.length);
}
const last=await pg.evaluate(()=>({s:+window.__g.S.s.toFixed(1), over:!!window.__g.S.over}));
console.log('DONE frames='+FRAMES,'end s='+last.s,'over='+last.over,'errors='+errs.length,errs.slice(0,2));
b.disconnect();process.exit(0);
