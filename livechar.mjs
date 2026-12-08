import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/?cb='+Date.now(),{waitUntil:'load',timeout:60000});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,7000));
await pg.evaluate(()=>{ const g=window.__g; g.startRun(777,0); const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden'); });
const st=await pg.evaluate(()=>{ const g=window.__g,S=g.S; let n=0; while(S.s<5400 && n++<90000){ S.invul=999; g.upd(1/60); }
  if(window.__composer)window.__composer.render();else g.renderer.render(g.scene,g.camera);
  return {s:+S.s.toFixed(0),v:+S.speed.toFixed(1),lvl:S.level+1}; });
await pg.screenshot({path:'/downloads/live-char-L4.png'}); console.log('LIVE',JSON.stringify(st));
await b.close(); process.exit(0);
