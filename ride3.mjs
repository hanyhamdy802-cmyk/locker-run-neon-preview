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
console.log('loop alone 5s: s='+loop.s+' t='+loop.t+' errors',errs.length,errs.slice(0,1));
const res=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true; window.__entSeen=new Set();
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  const step=(n)=>{ for(let i=0;i<n;i++){ S.paused=false;S.invul=1e9; g.upd(1/60); S.paused=true; } };
  const arrows=()=>{ let n=0; g.scene.children.forEach(o=>{ if(o.isMesh&&o.visible&&o.geometry&&o.geometry.type==='PlaneGeometry'&&o.geometry.parameters&&Math.abs(o.geometry.parameters.width-2.4)<.01) n++; }); return n; };
  let shot=null, guard=0;
  while(guard++<2000){ step(5); if(S.s>40 && arrows()>=2){ window.__silhouetteMask();comp.render(); shot={s:Math.round(S.s),a:arrows(),img:c.toDataURL('image/jpeg',0.95)}; break; } }
  guard=0; while(guard++<4000 && S.s<620) step(10);
  const coins=[]; for(const k of window.__entSeen){ const p=k.split('|'); if(p[0]==='coin') coins.push(+p[1]); }
  const n=coins.length, hi=Math.max(...coins), lo=Math.min(...coins);
  return {shot, s:Math.round(S.s), coins:n, lo, hi, perKm:+(n/((hi-lo)/1000)).toFixed(1)};
});
if(res.shot) fs.writeFileSync('/downloads/shots/arrow2.jpg',Buffer.from(res.shot.img.split(',')[1],'base64'));
console.log('arrow shot at s='+(res.shot&&res.shot.s)+' arrows='+(res.shot&&res.shot.a));
console.log('coins', res.coins, 'over', res.lo+'-'+res.hi+' m =>', res.perKm, 'per km');
b.disconnect();process.exit(0);
