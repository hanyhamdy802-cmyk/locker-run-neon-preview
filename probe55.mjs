import { open } from './tests/lib.mjs';
const t0 = Date.now();
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
const ready = await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 90000 }).then(() => true).catch(() => false);
const readyMs = Date.now() - t0;
const info = await p.evaluate(() => { const g = __g, S = g.S;
  g.startRun(7,0); S.run = true; for (let i=0;i<300;i++){ S.invul=1e9; g.upd(1/60); }
  S.invul=0;S.pu.shield=0;S.pu.boostT=0; const bn=document.getElementById('banner'); if(bn) bn.style.visibility='hidden';
  const r0 = performance.now(); g.render(); const ms = performance.now()-r0;
  return { firstRenderMs: +ms.toFixed(0), s: Math.round(S.s) }; });
await p.screenshot({ path: '/downloads/rider_man_ready_L1.png' });
console.log(JSON.stringify({ ready, readyMs, ...info }));
await b.close(); process.exit(0);
