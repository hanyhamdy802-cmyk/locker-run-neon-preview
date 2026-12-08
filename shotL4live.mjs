import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/?test=1',{waitUntil:'load',timeout:90000});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
await new Promise(r=>setTimeout(r,6000));
const st=await pg.evaluate(()=>{ const g=window.__g,S=g.S; g.startRun(777,0); g.advance(5100); for(let i=0;i<260;i++){ S.invul=999; g.upd(1/60);}
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  if(window.__composer){window.__composer.render();}else{g.renderer.render(g.scene,g.camera);}
  return {s:+S.s.toFixed(0), v:+S.speed.toFixed(1), lv:S.level+1, fog:g.scene.fog?{d:+g.scene.fog.density.toFixed(4),c:'#'+g.scene.fog.color.getHexString()}:null}; });
await pg.screenshot({path:'/downloads/lr-neon-L4-livebuild.png'});
console.log(JSON.stringify(st));
await b.close(); process.exit(0);
