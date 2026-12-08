import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
const errs=[]; pg.on('pageerror',e=>errs.push(String(e.message).slice(0,120)));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:45000});
console.log('scripts', await pg.evaluate(()=>[...document.scripts].map(s=>s.src.split('/').pop()).join(',')));
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true;
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  let seen=null;
  for(let k=0;k<9000;k++){ S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;
    if(!seen && S.s>505){ seen={s:Math.round(S.s), op:window.__lrBanner?getComputedStyle(window.__lrBanner).opacity:null, txt:window.__lrBanner?window.__lrBanner.textContent:null}; break; } }
  window.__silhouetteMask();comp.render();
  return {img:c.toDataURL('image/jpeg',0.92), seen, s:Math.round(S.s)};
});
fs.writeFileSync('/downloads/shots/banner-L1.jpg',Buffer.from(out.img.split(',')[1],'base64'));
await pg.screenshot({path:'/downloads/shots/banner-page.jpg',type:'jpeg',quality:88});
console.log('banner', JSON.stringify(out.seen), 's', out.s, 'errors', errs.length, errs.slice(0,2));
b.disconnect();process.exit(0);
