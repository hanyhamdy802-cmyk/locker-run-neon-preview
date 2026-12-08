import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:250000});
const pg=await b.newPage();
const errs=[]; pg.on('pageerror',e=>errs.push(String(e.message).slice(0,140)));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb='+Date.now(),{waitUntil:'load',timeout:45000});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
await new Promise(r=>setTimeout(r,5000));
const loop=await pg.evaluate(()=>({s:Math.round(window.__g.S.s), t:+window.__g.S.t.toFixed(2)}));
console.log('foreground page, loop alone after 5s: s='+loop.s+' t='+loop.t+' errors',errs.length,errs.slice(0,1));
const res=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true;
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  const step=(n)=>{ for(let i=0;i<n;i++){ S.paused=false;S.invul=1e9; g.upd(1/60); S.paused=true; } };
  const arrowsVisible=()=>{ let n=0; g.scene.children.forEach(o=>{ if(o.isMesh&&o.visible&&o.geometry&&o.geometry.type==='PlaneGeometry'&&o.geometry.parameters&&Math.abs(o.geometry.parameters.width-2.1)<.01) n++; }); return n; };
  const shots=[];
  let guard=0;
  while(guard++<400 && S.s<95){ step(4); const a=arrowsVisible(); if(a>=3 && shots.length<3){ window.__silhouetteMask();comp.render(); shots.push({s:Math.round(S.s), a, img:c.toDataURL('image/jpeg',0.94)}); } }
  return {shots, s:Math.round(S.s)};
});
res.shots.forEach((sh,i)=>{ fs.writeFileSync('/downloads/shots/arrow-'+i+'.jpg',Buffer.from(sh.img.split(',')[1],'base64')); console.log('shot',i,'s='+sh.s,'arrows='+sh.a); });
b.disconnect();process.exit(0);
