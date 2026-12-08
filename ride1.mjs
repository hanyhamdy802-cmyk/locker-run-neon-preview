import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:250000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
const errs=[]; pg.on('pageerror',e=>errs.push(String(e.message).slice(0,140)));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb='+Date.now(),{waitUntil:'load',timeout:45000});
console.log('scripts', await pg.evaluate(()=>[...document.scripts].map(s=>s.src.split('/').pop()).join(',')));
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
// the loop must be turning on its own before anything else is believed
await new Promise(r=>setTimeout(r,4000));
const loop=await pg.evaluate(()=>({s:Math.round(window.__g.S.s), t:+window.__g.S.t.toFixed(2)}));
console.log('loop turning without help: s='+loop.s+' t='+loop.t+' | errors', errs.length, errs.slice(0,2));
const res=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true; window.__entSeen=new Set();
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  const step=(n)=>{ for(let i=0;i<n;i++){ S.paused=false;S.invul=1e9; g.upd(1/60); S.paused=true; } };
  // ride to 200 m, no teleport
  let guard=0; while(S.s<200 && guard++<20000) step(10);
  window.__silhouetteMask();comp.render(); const at200=c.toDataURL('image/jpeg',0.94);
  // keep riding to 505 m for the banner
  guard=0; while(S.s<505 && guard++<20000) step(10);
  step(6);
  window.__silhouetteMask();comp.render(); const at505=c.toDataURL('image/jpeg',0.94);
  const banner={op:window.__lrBanner?getComputedStyle(window.__lrBanner).opacity:null, txt:window.__lrBanner?window.__lrBanner.textContent:null};
  // coin density from the s values in the census keys
  const coins=[]; for(const k of window.__entSeen){ const p=k.split('|'); if(p[0]==='coin') coins.push(+p[1]); }
  coins.sort((a,b)=>a-b);
  const n=coins.length, lo=coins[0]||0, hi=coins[n-1]||0;
  return {at200, at505, s:Math.round(S.s), banner, coins:n, lo, hi, perKm: n && hi>lo ? +(n/((hi-lo)/1000)).toFixed(1) : null};
});
fs.writeFileSync('/downloads/shots/ride-200.jpg',Buffer.from(res.at200.split(',')[1],'base64'));
fs.writeFileSync('/downloads/shots/ride-505.jpg',Buffer.from(res.at505.split(',')[1],'base64'));
await pg.screenshot({path:'/downloads/shots/ride-banner-page.jpg',type:'jpeg',quality:90});
console.log('s',res.s,'banner',JSON.stringify(res.banner),'| coins',res.coins,'over',res.lo,'-',res.hi,'m =>',res.perKm,'per km');
b.disconnect();process.exit(0);
