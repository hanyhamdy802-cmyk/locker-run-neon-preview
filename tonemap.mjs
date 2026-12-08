import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer,T=window.__THREE;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<200;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  window.__silhouetteMask();comp.render();
  const base=c.toDataURL('image/jpeg',0.9);
  const tm=R.toneMapping, exp=R.toneMappingExposure;
  R.toneMapping=T.NoToneMapping; R.toneMappingExposure=1; comp.render(); const none=c.toDataURL('image/jpeg',0.9);
  R.toneMapping=tm; R.toneMappingExposure=exp;
  return {base, none, tm, exp};
});
console.log('toneMapping was', out.tm, 'exposure', out.exp);
fs.writeFileSync('/downloads/shots/tm-base.jpg',Buffer.from(out.base.split(',')[1],'base64'));
fs.writeFileSync('/downloads/shots/tm-none.jpg',Buffer.from(out.none.split(',')[1],'base64'));
b.disconnect();process.exit(0);
