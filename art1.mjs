import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:60000});
console.log('scripts', await pg.evaluate(()=>[...document.scripts].map(s=>s.src.split('/').pop()).join(',')));
console.log('edges module loaded:', await pg.evaluate(()=>!!window.__neonEdges));
await pg.waitForFunction(()=>!!window.__dbg&&!!window.__startLevel,{timeout:60000,polling:300}).catch(e=>console.log('no dbg',e.message));
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){console.log('startLevel err',String(e));}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:120000,polling:500});
const info=await pg.evaluate(async()=>{ try {
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<330;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  window.__silhouetteMask();comp.render();
  const img=c.toDataURL('image/jpeg',0.92);
  // frame rate: real animation frames for 3 s at phone size
  S.paused=false;S.invul=1e9;
  let n=0; const t0=performance.now();
  await new Promise(res=>{ const step=()=>{ n++; if(performance.now()-t0<3000) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
  const fps=+(n/((performance.now()-t0)/1000)).toFixed(1);
  return {img, fps, passes:comp.passes.map(p=>p.constructor.name), calls:R.info.render.calls}; } catch(e) { return {err:String(e&&e.message||e)}; }
});
if(info.img) fs.writeFileSync('/downloads/shots/art-L1.jpg',Buffer.from(info.img.split(',')[1],'base64'));
console.log('ERR', info.err||'none'); console.log('fps', info.fps, 'passes', info.passes.length, 'drawcalls', info.calls);
b.disconnect();process.exit(0);
