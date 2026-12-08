import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
await new Promise(r=>setTimeout(r,2000));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S;
  const step=(n)=>{ for(let i=0;i<n;i++){ S.paused=false; g.upd(1/60); S.paused=true; } };
  let guard=0; while(guard++<2000 && S.s<60) step(3);
  const s0=+S.s.toFixed(1);
  S.paused=false; window.dispatchEvent(new KeyboardEvent('keydown',{key:' '}));
  let maxY=0; for(let i=0;i<40;i++){ g.upd(1/60); if(S.y>maxY) maxY=S.y; }
  S.paused=true;
  const afterJump=+S.s.toFixed(1);
  S.paused=false; for(let i=0;i<60;i++) g.upd(1/60); S.paused=true;
  const cdBefore=S.slideCd;
  S.paused=false; window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown'}));
  const sl=[+S.slide.toFixed(2)]; for(let i=0;i<10;i++){ g.upd(1/60); sl.push(+S.slide.toFixed(2)); }
  S.paused=true;
  return {s0, maxY:+maxY.toFixed(2), afterJump, cdBefore, slideSeq:sl};
});
console.log(JSON.stringify(out));
b.disconnect();process.exit(0);
