import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/?test=1',{waitUntil:'load',timeout:90000});
await pg.waitForFunction(()=>window.__g,{timeout:60000}); await new Promise(r=>setTimeout(r,6000));
const st=await pg.evaluate(()=>{ const g=window.__g,S=g.S; g.startRun(777,0);
  const near=()=>{ let best=null; for(const c of g.chunks()){ if(!c.cs) continue; for(const e of c.cs){ if(!e.alive) continue; const d=e.s-S.s; if(d>1.2 && (!best||d<best)) best=d; } } return best; };
  let hit=null;
  for(let i=0;i<6000;i++){ S.invul=999; g.upd(1/60); const d=near(); if(d!==null && d<3.0){ hit=+d.toFixed(2); break; } }
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  if(window.__composer){window.__composer.render();}else{g.renderer.render(g.scene,g.camera);}
  // on-screen sizes: nearest coin diameter vs player height
  const T=window.__THREE; let coinPx=null, d0=null;
  for(const c of g.chunks()){ if(!c.cs) continue; for(const e of c.cs){ if(!e.alive) continue; const d=e.s-S.s; if(d>0.5 && (d0===null||d<d0)) d0=d; } }
  return {s:+S.s.toFixed(1), v:+S.speed.toFixed(1), hit, nearest:+String(d0).slice(0,5)}; });
await pg.screenshot({path:'/downloads/lr-neon-live-coin2.png'});
console.log(JSON.stringify(st));
await b.close(); process.exit(0);
