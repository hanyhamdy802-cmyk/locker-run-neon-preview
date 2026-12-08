import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:60000});
await pg.waitForFunction(()=>!!window.__dbg&&!!window.__startLevel,{timeout:60000,polling:300}).catch(()=>{});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:120000,polling:500});
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<330;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  comp.render();                       // never call silhouetteMask
  const noMask=c.toDataURL('image/jpeg',0.92);
  window.__silhouetteMask();comp.render();
  const withMask=c.toDataURL('image/jpeg',0.92);
  return {noMask, withMask};
});
fs.writeFileSync('/downloads/shots/mask-none.jpg',Buffer.from(out.noMask.split(',')[1],'base64'));
fs.writeFileSync('/downloads/shots/mask-on.jpg',Buffer.from(out.withMask.split(',')[1],'base64'));
console.log('done');
b.disconnect();process.exit(0);
