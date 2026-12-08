import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.reload({waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{if(window.__dbg){window.__dbg.renderer.setSize(8,8);window.__dbg.composer.setSize(8,8);}});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:120000,polling:500});
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,T=window.__THREE;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<300;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  let nan=0; g.scene.traverse(o=>{const m=o.material;if(m&&m.color&&(!isFinite(m.color.r)||!isFinite(m.color.g)||!isFinite(m.color.b)))nan++;});
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  window.__dbg.renderer.setPixelRatio(1);window.__dbg.renderer.setSize(412,915,false);comp.setSize(412,915);
  window.__silhouetteMask();comp.render();
  const run=c.toDataURL('image/jpeg',0.92);
  // slide
  for(let i=0;i<60;i++){S.paused=false;S.invul=1e9;if(i===40)g.act.down();g.upd(1/60);S.paused=true;}
  window.__silhouetteMask();comp.render();
  const slide=c.toDataURL('image/jpeg',0.92);
  // shield: force it on
  S.slide=0; S.pu.shield=6;
  for(let i=0;i<20;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  const bub=window.__g.playerRef? null : null;
  window.__silhouetteMask();comp.render();
  const shield=c.toDataURL('image/jpeg',0.92);
  let bubbleVis=null, rim=null; g.player.traverse(o=>{ if(o.isMesh&&o.geometry&&o.geometry.type==='SphereGeometry'&&o.material&&o.material.transparent&&o.material.blending===2) bubbleVis=o.visible; });
  rim=window.__dbg&&window.__dbg.rimHex||null;
  return {nan, run, slide, shield, bubbleVis};
});
console.log('NaN materials in scene:', out.nan, '| shield sphere visible:', out.bubbleVis);
fs.writeFileSync('/downloads/shots/v3-run.jpg',Buffer.from(out.run.split(',')[1],'base64'));
fs.writeFileSync('/downloads/shots/v3-slide.jpg',Buffer.from(out.slide.split(',')[1],'base64'));
fs.writeFileSync('/downloads/shots/v3-shield.jpg',Buffer.from(out.shield.split(',')[1],'base64'));
const cen=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,res=[];
  for(let L=1;L<=6;L++){ window.__entSeen=new Set(); window.__startLevel(L); S.paused=true; const s0=S.s; let st=0;
    while(st<12000 && S.s-s0<2500){ S.paused=false;S.invul=1e9; for(let i=0;i<100;i++) g.upd(1/60); S.paused=true; st+=100; }
    const byType={}; for(const k of window.__entSeen){ const t=k.split('|')[0]; byType[t]=(byType[t]||0)+1; }
    res.push({L, dist:Math.round(S.s-s0), coins:byType.coin||0, byType}); }
  return res;
});
for(const r of cen) console.log('L'+r.L, r.dist+'m', 'coins='+r.coins, JSON.stringify(r.byType));
b.disconnect();process.exit(0);
