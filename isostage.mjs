import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:250000});
const pg=await b.newPage();
const errs=[]; pg.on('pageerror',e=>errs.push(String(e.message).slice(0,140)));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb='+Date.now(),{waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
await new Promise(r=>setTimeout(r,3000));
const res=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true;
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  const step=(n)=>{ for(let i=0;i<n;i++){ S.paused=false;S.invul=1e9; g.upd(1/60); S.paused=true; } };
  const arr=[]; g.scene.children.forEach(o=>{ if(o.isMesh&&o.geometry&&o.geometry.parameters&&o.geometry.parameters.width>2.7&&o.geometry.parameters.width<2.9) arr.push(o); });
  let guard=0; while(guard++<1500){ step(4); if(arr.filter(a=>a.visible).length>=2 && S.s>25) break; }
  window.__silhouetteMask();comp.render(); const withArrows=c.toDataURL('image/jpeg',0.95);
  const was=arr.map(a=>a.visible); arr.forEach(a=>a.visible=false);
  window.__silhouetteMask();comp.render(); const noArrows=c.toDataURL('image/jpeg',0.95);
  arr.forEach((a,i)=>a.visible=was[i]);
  return {s:Math.round(S.s), n:arr.length, withArrows, noArrows};
});
fs.writeFileSync('/downloads/shots/iso-with.jpg',Buffer.from(res.withArrows.split(',')[1],'base64'));
fs.writeFileSync('/downloads/shots/iso-without.jpg',Buffer.from(res.noArrows.split(',')[1],'base64'));
console.log('s='+res.s,'arrow meshes='+res.n,'errors',errs.length,errs.slice(0,1));
b.disconnect();process.exit(0);
