import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.reload({waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{if(window.__dbg){window.__dbg.renderer.setSize(8,8);window.__dbg.composer.setSize(8,8);}});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
try{await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:120000,polling:500});}catch(e){console.log('NOT READY');}
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,res=[];
  for(let L=1;L<=6;L++){
    window.__entSeen=new Set(); window.__startLevel(L); S.paused=true; const s0=S.s; let steps=0;
    while(steps<12000 && S.s-s0<2500){ S.paused=false; S.invul=1e9; for(let i=0;i<100;i++) g.upd(1/60); S.paused=true; steps+=100; }
    const seen=[...window.__entSeen]; const byType={}, byColour={};
    for(const k of seen){ const [t,s,l,c]=k.split('|'); byType[t]=(byType[t]||0)+1; byColour[c+'/'+(l==='1'?'lethal':'soft')]=(byColour[c+'/'+(l==='1'?'lethal':'soft')]||0)+1; }
    res.push({L, dist:Math.round(S.s-s0), byType, byColour});
  }
  return res;
});
for(const r of out) console.log('L'+r.L, r.dist+'m', JSON.stringify(r.byType), JSON.stringify(r.byColour));
const fr=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<300;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  window.__dbg.renderer.setPixelRatio(1);window.__dbg.renderer.setSize(412,915,false);comp.setSize(412,915);
  window.__silhouetteMask();comp.render();
  const run=c.toDataURL('image/jpeg',0.92);
  for(let i=0;i<60;i++){S.paused=false;S.invul=1e9;if(i===40)g.act.down();g.upd(1/60);S.paused=true;}
  window.__silhouetteMask();comp.render();
  return {run,slide:c.toDataURL('image/jpeg',0.92)};
});
fs.writeFileSync('/downloads/shots/oval-run.jpg',Buffer.from(fr.run.split(',')[1],'base64'));
fs.writeFileSync('/downloads/shots/oval-slide.jpg',Buffer.from(fr.slide.split(',')[1],'base64'));
console.log('frames done');
b.disconnect();process.exit(0);
