import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:60000});
console.log('bundle', await pg.evaluate(()=>[...document.scripts].map(s=>s.src.split('/').pop()).join(',')));
await pg.evaluate(()=>{if(window.__dbg){window.__dbg.renderer.setSize(8,8);window.__dbg.composer.setSize(8,8);}});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:120000,polling:500});
const cen=await pg.evaluate(()=>{ const g=window.__g,S=g.S,res=[];
  for(let L=1;L<=6;L++){ window.__entSeen=new Set(); window.__startLevel(L); S.paused=true; const s0=S.s; let st=0;
    while(st<12000 && S.s-s0<2500){ S.paused=false;S.invul=1e9; for(let i=0;i<100;i++) g.upd(1/60); S.paused=true; st+=100; }
    const byType={}; for(const k of window.__entSeen){ const t=k.split('|')[0]; byType[t]=(byType[t]||0)+1; }
    res.push({L,dist:Math.round(S.s-s0),byType}); }
  return res; });
for(const r of cen) console.log('L'+r.L, r.dist+'m', JSON.stringify(r.byType));
const sw=await pg.evaluate(()=>{ const g=window.__g,S=g.S,res=[];
  for(let L=1;L<=6;L++){ window.__trapGate=null; window.__startLevel(L); S.paused=true; const s0=S.s; let st=0,maxLeft=0,removed=0;
    while(st<9000 && S.s-s0<3500){ S.paused=false;S.invul=1e9; for(let i=0;i<100;i++) g.upd(1/60); S.paused=true; st+=100;
      const tg=window.__trapGate; if(tg){ maxLeft=Math.max(maxLeft,tg.left); removed=Math.max(removed,tg.removed);} }
    res.push({L,to:Math.round(S.s),maxTrapsLeft:maxLeft,barsRemoved:removed}); }
  return res; });
console.log('SWEEP', JSON.stringify(sw));
const fr=await pg.evaluate(()=>{ const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement;
  const out={};
  for(const L of [1,4]){ window.__startLevel(L); S.paused=true;
    for(let i=0;i<330;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
    comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
    window.__dbg.renderer.setPixelRatio(1);window.__dbg.renderer.setSize(412,915,false);comp.setSize(412,915);
    window.__silhouetteMask();comp.render(); out['L'+L]=c.toDataURL('image/jpeg',0.92); }
  return out; });
fs.writeFileSync('/downloads/shots/cars-L1.jpg',Buffer.from(fr['L1'].split(',')[1],'base64'));
fs.writeFileSync('/downloads/shots/cars-L4.jpg',Buffer.from(fr['L4'].split(',')[1],'base64'));
b.disconnect();process.exit(0);
