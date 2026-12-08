import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:300000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:45000});
await pg.waitForFunction(()=>!!window.__dbg&&!!window.__startLevel,{timeout:40000,polling:300}).catch(()=>{});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500});
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<200;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  const shot=()=>{comp.render();return c.toDataURL('image/jpeg',0.9);};
  const base=shot();
  const lights=[]; g.scene.traverse(o=>{ if(o.isLight) lights.push(o); });
  lights.forEach(l=>l.visible=false); const nolight=shot(); lights.forEach(l=>l.visible=true);
  return {base,nolight,nLights:lights.length, types:lights.map(l=>l.type).join(',')};
});
fs.writeFileSync('/downloads/shots/oval-base.jpg',Buffer.from(out.base.split(',')[1],'base64'));
fs.writeFileSync('/downloads/shots/oval-nolight.jpg',Buffer.from(out.nolight.split(',')[1],'base64'));
console.log('lights', out.nLights, out.types);
b.disconnect();process.exit(0);
