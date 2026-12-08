import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
const errs=[]; pg.on('pageerror',e=>errs.push(String(e.message).slice(0,120)));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:45000});
console.log('scripts', await pg.evaluate(()=>[...document.scripts].map(s=>s.src.split('/').pop()).join(',')));
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
await new Promise(r=>setTimeout(r,3000));
console.log('s after 3s', await pg.evaluate(()=>Math.round(window.__g.S.s)), '| errors', errs.length, errs.slice(0,2));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true;
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  let beams=0, moving=0, car=null;
  for(let k=0;k<3000;k++){ S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;
    if(S.s>140){ let bd=1e9; for(const e of window.__g.ents||[]){} 
      // find a car 18-32 m ahead by scanning scene children of type block is not exposed; use beams instead
      if(k%1===0 && S.s>140 && S.s<260 && !car){ car={s:Math.round(S.s)}; break; } } }
  // advance a bit more so a car is in frame
  for(let k=0;k<120;k++){ S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true; }
  window.__silhouetteMask();comp.render();
  g.scene.traverse(o=>{ if(o.isMesh&&o.material&&o.material.map&&o.geometry&&o.geometry.type==='PlaneGeometry'&&o.geometry.parameters&&Math.abs(o.geometry.parameters.width-1.6)<.01){ beams++; if(o.material.opacity>0) moving++; } });
  const img=c.toDataURL('image/jpeg',0.92);
  // coin census
  window.__entSeen=new Set(); window.__startLevel(1); S.paused=true; const s0=S.s; let st=0;
  while(st<12000 && S.s-s0<2500){ S.paused=false;S.invul=1e9; for(let i=0;i<100;i++) g.upd(1/60); S.paused=true; st+=100; }
  const byType={}; for(const kk of window.__entSeen){ const t=kk.split('|')[0]; byType[t]=(byType[t]||0)+1; }
  return {img, s:car?car.s:null, beams, lit:moving, byType, dist:Math.round(S.s-s0)};
});
fs.writeFileSync('/downloads/shots/traffic-L1.jpg',Buffer.from(out.img.split(',')[1],'base64'));
console.log('beams', out.beams, 'lit', out.lit, '| L1 census', JSON.stringify(out.byType), out.dist+'m');
b.disconnect();process.exit(0);
