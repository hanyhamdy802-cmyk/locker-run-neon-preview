import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:120000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:40000});
console.log('scripts', await pg.evaluate(()=>[...document.scripts].map(s=>s.src.split('/').pop()).join(',')));
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:45000,polling:400}).catch(()=>{});
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true;
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  for(let k=0;k<400;k++){ S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true; }
  S.s = 494; for(let k=0;k<40;k++){ S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true; }
  window.__silhouetteMask();comp.render();
  return {img:c.toDataURL('image/jpeg',0.92), s:Math.round(S.s), op:window.__lrBanner?getComputedStyle(window.__lrBanner).opacity:null, txt:window.__lrBanner?window.__lrBanner.textContent:null};
});
fs.writeFileSync('/downloads/shots/banner-L1.jpg',Buffer.from(out.img.split(',')[1],'base64'));
await pg.screenshot({path:'/downloads/shots/banner-page.jpg',type:'jpeg',quality:88});
console.log('banner', out.op, JSON.stringify(out.txt), 's', out.s);
b.disconnect();process.exit(0);
