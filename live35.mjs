import puppeteer from 'puppeteer-core';
const URL='https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
const loaded=[]; pg.on('response',r=>{ const u=r.url(); if(/assets\/main-.*\.js/.test(u)) loaded.push(u); });
pg.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,200)));
await pg.goto(URL,{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:90000});
await new Promise(r=>setTimeout(r,5000));
console.log('BUNDLE',JSON.stringify(loaded));
const st=await pg.evaluate(()=>{ const g=window.__g,S=g.S; g.startRun(777,0);
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';}
  const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  let n=0; while(S.s<35 && n++<20000){ S.invul=999; g.upd(1/60); } S.invul=999; S.paused=true;
  if(window.__composer)window.__composer.render();else g.renderer.render(g.scene,g.camera);
  return {s:+S.s.toFixed(1), v:+S.speed.toFixed(1), coins:S.coins, shield:+(S.pu&&S.pu.shield||0), avatar:window.__avatar.clips}; });
console.log('AT35',JSON.stringify(st));
await pg.screenshot({path:'/downloads/live-35m.png'});
await b.close(); process.exit(0);
