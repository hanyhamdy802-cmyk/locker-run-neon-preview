import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:250000});
const pg=await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
await new Promise(r=>setTimeout(r,2500));
await pg.evaluate(()=>{ const o=window.requestAnimationFrame.bind(window); window.__fc=0; window.requestAnimationFrame=(f)=>{window.__fc++; return o(f);}; });
for (const [w,h] of [[206,457],[160,360],[120,270]]) {
  await pg.evaluate(([w,h])=>{ const R=window.__dbg.renderer, comp=window.__dbg.composer;
    R.setPixelRatio(1); R.setSize(w,h,false); comp.setSize(w,h);
    comp.passes[0].camera.aspect=w/h; comp.passes[0].camera.updateProjectionMatrix(); window.__fc=0; }, [w,h]);
  await new Promise(r=>setTimeout(r,4000));
  const fc=await pg.evaluate(()=>window.__fc);
  console.log(w+'x'+h, 'fps', (fc/4).toFixed(2));
}
b.disconnect();process.exit(0);
