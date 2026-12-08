import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.reload({waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{if(window.__dbg){window.__dbg.renderer.setSize(8,8);window.__dbg.composer.setSize(8,8);}});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:120000,polling:500});
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<300;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  const cam=comp.passes[0].camera; cam.aspect=412/915; cam.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  comp.render(); const a=c.toDataURL('image/jpeg',0.92);
  R.render(g.scene,cam); const b2=c.toDataURL('image/jpeg',0.92);
  const bp=window.__dbg.bloomPass; const be=bp.enabled; bp.enabled=false; comp.render(); const d=c.toDataURL('image/jpeg',0.92); bp.enabled=be;
  return {a,b2,d,passes:comp.passes.map(p=>p.constructor.name)};
});
console.log('passes', JSON.stringify(out.passes));
fs.writeFileSync('/downloads/shots/post-composer.jpg',Buffer.from(out.a.split(',')[1],'base64'));
fs.writeFileSync('/downloads/shots/post-raw.jpg',Buffer.from(out.b2.split(',')[1],'base64'));
fs.writeFileSync('/downloads/shots/post-nobloom.jpg',Buffer.from(out.d.split(',')[1],'base64'));
b.disconnect();process.exit(0);
