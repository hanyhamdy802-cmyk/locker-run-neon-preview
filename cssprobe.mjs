import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
const info=await pg.evaluate(()=>{
  const o=document.getElementById('over'), st=document.getElementById('stage');
  const cs=o?getComputedStyle(o):null, cs2=st?getComputedStyle(st):null;
  return {over: o?{display:cs.display,opacity:cs.opacity,visibility:cs.visibility,z:cs.zIndex,bg:cs.backgroundImage.slice(0,90),cls:o.className}:null,
          stage: st?{shadow:cs2.boxShadow}:null};
});
console.log('CSS', JSON.stringify(info));
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
const cap=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<200;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  window.__silhouetteMask();comp.render();
  const o=document.getElementById('over'); const hidden=o?getComputedStyle(o).display:null;
  return {canvas:c.toDataURL('image/jpeg',0.9), overDisplay:hidden};
});
fs.writeFileSync('/downloads/shots/css-canvas.jpg',Buffer.from(cap.canvas.split(',')[1],'base64'));
await pg.screenshot({path:'/downloads/shots/css-fullpage.jpg',type:'jpeg',quality:90});
console.log('over display during play:', cap.overDisplay);
b.disconnect();process.exit(0);
