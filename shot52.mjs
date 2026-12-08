import puppeteer from 'puppeteer-core';
const U='https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/?test=1';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const HIDE="const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');";
async function page(){ const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
  pg.on('pageerror',e=>console.log('ERR',String(e).slice(0,200)));
  await pg.goto(U,{waitUntil:'load',timeout:90000}); await pg.waitForFunction(()=>window.__g,{timeout:60000});
  await new Promise(r=>setTimeout(r,6000)); return pg; }
async function shoot(pg,name){ await pg.evaluate(()=>{ if(window.__composer){window.__composer.render();}else{window.__g.renderer.render(window.__g.scene,window.__g.camera);} }); await pg.screenshot({path:'/downloads/'+name}); }
{ const pg=await page();
  const st=await pg.evaluate((HIDE)=>{ const g=window.__g,S=g.S; g.startRun(777,0);
    const trace=[]; for(let i=1;i<=160;i++){ S.invul=999; g.upd(1/60); if(i%20===0) trace.push(+(S.speed).toFixed(1)); }
    g.advance(2600); for(let i=0;i<200;i++){ S.invul=999; g.upd(1/60); }
    const f=g.sample(S.s+18); const car=g.OB.make(3).m; car.position.copy(f.p).addScaledVector(f.R,-2.4); car.rotation.y=Math.atan2(-f.F.x,-f.F.z); g.scene.add(car);
    eval(HIDE); return {s:+S.s.toFixed(0), v:+S.speed.toFixed(1), lv:S.level+1, trace}; },HIDE);
  await shoot(pg,'lr-neon-live-speed.png'); console.log('speed',JSON.stringify(st)); await pg.close(); }
{ const pg=await page();
  const st=await pg.evaluate((HIDE)=>{ const g=window.__g,S=g.S; g.startRun(777,0); for(let i=0;i<30;i++){ S.invul=999; g.upd(1/60);}
    let best=null; for(const c of g.chunks()){ if(!c.cs) continue; for(const e of c.cs){ if(!e.alive) continue; const d=e.s-S.s; if(d>2 && (!best||d<best.d)) best={d,s:e.s}; } }
    if(best){ g.advance(best.s-2.2); for(let i=0;i<3;i++){ S.invul=999; g.upd(1/60);} }
    eval(HIDE); return {s:+S.s.toFixed(1), v:+S.speed.toFixed(1), coinAhead:best?+best.d.toFixed(1):null}; },HIDE);
  await shoot(pg,'lr-neon-live-coin.png'); console.log('coin',JSON.stringify(st)); await pg.close(); }
await b.close(); process.exit(0);
