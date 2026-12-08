import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
pg.on('pageerror',e=>console.log('ERR',String(e).slice(0,200)));
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/?test=1',{waitUntil:'load',timeout:90000});
await pg.waitForFunction(()=>window.__g,{timeout:60000}); await new Promise(r=>setTimeout(r,6000));
const res=await pg.evaluate(()=>{ const g=window.__g,S=g.S; g.startRun(777,0);
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  const marks={}; let n=0;
  const want=[4900,5100,5400,6000,7000];
  while(S.s<7100 && n++<40000){ S.invul=999; g.upd(1/60); for(const w of want){ if(!marks[w] && S.s>=w){ if(window.__composer){} marks[w]={s:+S.s.toFixed(0),lv:S.level+1,hidden:S.cityHidden}; } } }
  return {n, s:+S.s.toFixed(0), lv:S.level+1, marks, hidden:S.cityHidden};
});
console.log(JSON.stringify(res));
await pg.evaluate(()=>{ if(window.__composer){window.__composer.render();}else{window.__g.renderer.render(window.__g.scene,window.__g.camera);} });
await pg.screenshot({path:'/downloads/lr-neon-L54-end.png'});
await b.close(); process.exit(0);
