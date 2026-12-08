import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:45000});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true;
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  const count=()=>{ let n=0; g.scene.children.forEach(o=>{ if(o.isMesh&&o.visible&&o.geometry&&o.geometry.type==='PlaneGeometry'&&o.geometry.parameters&&Math.abs(o.geometry.parameters.width-1.5)<.01) n++; }); return n; };
  let best=null, bestN=0, log=[];
  for(let k=0;k<900;k++){ S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;
    const n=count(); if(k%30===0) log.push(Math.round(S.s)+':'+n);
    if(n>bestN){ bestN=n; best={s:Math.round(S.s)}; } if(S.s>900) break; }
  S.paused=false;S.invul=1e9;
  // re-run to the best spot
  window.__startLevel(1);S.paused=true; let shot=null;
  for(let k=0;k<2000;k++){ S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true; if(count()>0){ shot=c.toDataURL('image/jpeg',0.92); break; } }
  if(!shot){ window.__silhouetteMask(); comp.render(); shot=c.toDataURL('image/jpeg',0.92); }
  else { window.__silhouetteMask(); comp.render(); shot=c.toDataURL('image/jpeg',0.92); }
  return {img:shot, bestN, best, log:log.slice(0,14)};
});
fs.writeFileSync('/downloads/shots/arrows-L1.jpg',Buffer.from(out.img.split(',')[1],'base64'));
console.log('max visible arrows', out.bestN, 'at', JSON.stringify(out.best), '| scan', out.log.join(' '));
b.disconnect();process.exit(0);
