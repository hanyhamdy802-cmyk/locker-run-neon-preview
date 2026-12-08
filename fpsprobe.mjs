import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:250000});
const pg=await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
await new Promise(r=>setTimeout(r,2500));
await pg.evaluate(()=>{ const o=window.requestAnimationFrame.bind(window); window.__fc=0; window.requestAnimationFrame=(f)=>{window.__fc++; return o(f);}; });
for (const cfg of [[412,915,1],[412,915,.5],[480,270,1],[320,180,1]]) {
  await pg.evaluate(([w,h,d])=>{ const R=window.__dbg.renderer, comp=window.__dbg.composer;
    R.setPixelRatio(d); R.setSize(w,h,false); comp.setSize(w,h);
    comp.passes[0].camera.aspect=w/h; comp.passes[0].camera.updateProjectionMatrix(); window.__fc=0; }, cfg);
  await new Promise(r=>setTimeout(r,4000));
  const fc=await pg.evaluate(()=>window.__fc);
  console.log(cfg.join('x'), 'fps', (fc/4).toFixed(2));
}
b.disconnect();process.exit(0);
