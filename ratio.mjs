import puppeteer from 'puppeteer-core';
const URL='https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb=';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:250000});
async function run(off){
  const pg=await b.newPage();
  const errs=[]; pg.on('pageerror',e=>errs.push(String(e.message).slice(0,120)));
  await pg.setRequestInterception(true);
  pg.on('request',r=>{ if(off && r.url().includes('neon-edges')) r.abort(); else r.continue(); });
  await pg.setCacheEnabled(false);
  await pg.goto(URL+Date.now(),{waitUntil:'load',timeout:60000});
  await new Promise(r=>setTimeout(r,2000));
  await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
  await new Promise(r=>setTimeout(r,3000));
  await pg.evaluate(()=>{ const o=window.requestAnimationFrame.bind(window); window.__fc=0; window.requestAnimationFrame=(f)=>{window.__fc++; return o(f);}; window.__s0=window.__g?window.__g.S.s:0; });
  await new Promise(r=>setTimeout(r,7000));
  const st=await pg.evaluate(()=>({fc:window.__fc, ds:+(window.__g.S.s-window.__s0).toFixed(1), edges:!!window.__neonEdges}));
  await pg.close();
  return {...st, off, errs:errs.length};
}
const on1=await run(false), off=await run(true), on2=await run(false);
console.log('module ON  #1: frames', on1.fc, 'fps', (on1.fc/7).toFixed(2), 'metres', on1.ds, 'moduleLoaded', on1.edges, 'errors', on1.errs);
console.log('module OFF   : frames', off.fc, 'fps', (off.fc/7).toFixed(2), 'metres', off.ds, 'moduleLoaded', off.edges, 'errors', off.errs);
console.log('module ON  #2: frames', on2.fc, 'fps', (on2.fc/7).toFixed(2), 'metres', on2.ds, 'moduleLoaded', on2.edges, 'errors', on2.errs);
console.log('RATIO off/on  :', (off.fc/((on1.fc+on2.fc)/2)).toFixed(2));
b.disconnect();process.exit(0);
