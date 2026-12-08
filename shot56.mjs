import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/?test=1',{waitUntil:'load',timeout:90000});
await pg.waitForFunction(()=>window.__g,{timeout:60000}); await new Promise(r=>setTimeout(r,6000));
await pg.evaluate(()=>{ const g=window.__g,S=g.S; g.startRun(777,0);
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden'); });
for (const t of [5100,5250,5400,5550,5700]) {
  const st=await pg.evaluate((t)=>{ const g=window.__g,S=g.S; let n=0; while(S.s<t && n++<40000){ S.invul=999; g.upd(1/60); }
    if(window.__composer){window.__composer.render();}else{g.renderer.render(g.scene,g.camera);}
    return {s:+S.s.toFixed(0), lv:S.level+1}; },t);
  await pg.screenshot({path:'/downloads/lr-neon-L56-'+t+'.png'}); console.log(t,JSON.stringify(st)); }
await b.close(); process.exit(0);
