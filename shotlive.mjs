import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,300)));
const bad=[]; pg.on('response',r=>{const u=r.url(); if(r.status()>=400) bad.push(r.status()+' '+u.slice(-60));});
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/?test=1',{waitUntil:'load',timeout:90000});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
await new Promise(r=>setTimeout(r,6000));
const st=await pg.evaluate(()=>{
  const g=window.__g,S=g.S; g.startRun(777,0);
  let n=0; while(S.s<150 && n++<3000){ S.invul=999; g.step(0.2); }
  for(let i=0;i<3;i++){ S.invul=999; g.upd(1/60); }
  if(window.__composer){window.__composer.render();}else{g.renderer.render(g.scene,g.camera);}
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';}
  const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  return {s:+S.s.toFixed(1),coins:S.coins,hud:{m:document.getElementById('meters')?.textContent,spd:document.getElementById('spd')?.textContent,score:document.getElementById('dist')?.textContent}};
});
await pg.screenshot({path:'/downloads/lr-neon-live.png'});
console.log(JSON.stringify({st,errs,bad:bad.slice(0,6)}));
await b.close(); process.exit(0);
