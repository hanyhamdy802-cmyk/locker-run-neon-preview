import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:250000});
const pg=await b.newPage();
const errs=[]; pg.on('pageerror',e=>errs.push(String(e.message).slice(0,140)));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb='+Date.now(),{waitUntil:'load',timeout:45000});
const scr=await pg.evaluate(()=>[...document.scripts].map(s=>s.src).join(','));
console.log('scripts:',scr);
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
await new Promise(r=>setTimeout(r,4000));
const loop=await pg.evaluate(()=>({s:Math.round(window.__g.S.s)}));
console.log('loop alone: s='+loop.s,'errors',errs.length,errs.slice(0,1));
const res=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true; window.__entSeen=new Set();
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  const step=(n)=>{ for(let i=0;i<n;i++){ S.paused=false;S.invul=1e9; g.upd(1/60); S.paused=true; } };
  const arrows=()=>{ let n=0; g.scene.children.forEach(o=>{ if(o.isMesh&&o.visible&&o.geometry&&o.geometry.parameters&&o.geometry.parameters.width>2.7&&o.geometry.parameters.width<2.9) n++; }); return n; };
  let guard=0,a1=0;
  while(guard++<1500){ step(4); a1=arrows(); if(a1>=2 && S.s>25) break; }
  const out=[];
  for (const t of [-0.85, 0.85]) { window.__arrowTilt=t; step(1); window.__silhouetteMask(); comp.render(); out.push({t,img:c.toDataURL('image/jpeg',0.95)}); }
  return {s:Math.round(S.s),a:a1,out};
});
res.out.forEach((o,i)=>fs.writeFileSync('/downloads/shots/arrowT'+(i?'pos':'neg')+'.jpg',Buffer.from(o.img.split(',')[1],'base64')));
console.log('arrow frame at s='+res.s,'arrow planes visible='+res.a,'errors',errs.length,errs.slice(0,2));
b.disconnect();process.exit(0);
