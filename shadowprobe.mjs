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
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  const casters=[],receivers=[]; let dir=null;
  g.scene.traverse(o=>{ if(o.isLight&&o.isDirectionalLight) dir={cast:o.castShadow,shadow:o.shadow&&{mapSize:[o.shadow.mapSize.x,o.shadow.mapSize.y],radius:o.shadow.radius,bias:o.shadow.bias,cam:[o.shadow.camera.left,o.shadow.camera.right,o.shadow.camera.top,o.shadow.camera.bottom]}}; if(o.isMesh&&o.castShadow) casters.push(o.name||o.type); if(o.isMesh&&o.receiveShadow) receivers.push(o.name||o.type); });
  const sm=R.shadowMap.enabled;
  const shot=()=>{comp.render();return c.toDataURL('image/jpeg',0.92);};
  const withShadow=shot();
  R.shadowMap.enabled=false; g.scene.traverse(o=>{ if(o.isMesh){o.castShadow=false;o.receiveShadow=false;} if(o.material) o.material.needsUpdate=true; });
  const noShadow=shot();
  R.shadowMap.enabled=sm;
  return {sm, dir, nCasters:casters.length, nReceivers:receivers.length, casters:casters.slice(0,6), receivers:receivers.slice(0,6), withShadow, noShadow};
});
console.log('shadowMap.enabled', out.sm, '| casters', out.nCasters, out.casters, '| receivers', out.nReceivers, out.receivers);
console.log('dir light', JSON.stringify(out.dir));
fs.writeFileSync('/downloads/shots/sh-on.jpg',Buffer.from(out.withShadow.split(',')[1],'base64'));
fs.writeFileSync('/downloads/shots/sh-off.jpg',Buffer.from(out.noShadow.split(',')[1],'base64'));
b.disconnect();process.exit(0);
