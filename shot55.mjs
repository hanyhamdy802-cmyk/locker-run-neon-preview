import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
pg.on('pageerror',e=>console.log('ERR',String(e).slice(0,200)));
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/?test=1',{waitUntil:'load',timeout:90000});
await pg.waitForFunction(()=>window.__g,{timeout:60000}); await new Promise(r=>setTimeout(r,6000));
await pg.evaluate(()=>{ const g=window.__g,S=g.S; g.startRun(777,0);
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden'); window.__st=[]; });
for (const [tag,target] of [['L4start',5060],['L4mid',5360],['L4late',6500]]) {
  const st=await pg.evaluate((target)=>{ const g=window.__g,S=g.S; let n=0;
    while(S.s<target && n++<40000){ S.invul=999; g.upd(1/60); }
    if(window.__composer){window.__composer.render();}else{g.renderer.render(g.scene,g.camera);}
    return {s:+S.s.toFixed(0), v:+S.speed.toFixed(1), lv:S.level+1, city:window.__g.scene.children.length}; },target);
  await pg.screenshot({path:'/downloads/lr-neon-L55-'+tag+'.png'});
  console.log(tag,JSON.stringify(st)); }
await b.close(); process.exit(0);
