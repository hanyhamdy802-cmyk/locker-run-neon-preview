import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
p.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 200)));
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 90000 }).catch(() => {});
await p.evaluate(() => { const g = __g, S = g.S; g.startRun(7, 0); S.run = true; for (let i = 0; i < 150; i++) { S.invul = 1e9; g.upd(1 / 60); } S.pu.boostT = 0; S.pu.shield = 0; S.invul = 0; window.__rigPose = null; g.upd(1 / 60); g.render(); });
for (const n of ['ride', 'leanL', 'leanR', 'ollie', 'high', 'slide', 'crash', 'getup']) {
  await p.evaluate(nn => { const R = window.__rig; R.setPose(nn); R.snap(); window.__g.render(); }, n);
  await p.screenshot({ path: `/downloads/rig_${n}.png` });
}
const l6 = await p.evaluate(() => { const g = __g, S = g.S;
  g.advance(14600); for (let i = 0; i < 240; i++) { S.invul = 1e9; g.upd(1 / 60); } g.render();
  const t0 = performance.now(); g.render(); const ms = performance.now() - t0;
  return { v: +S.speed.toFixed(1), fov: +(g.camera ? g.camera.fov : NaN), slines: +(window.__slines ? window.__slines.style.opacity : NaN), ms: +ms.toFixed(0) }; });
console.log('L6', JSON.stringify(l6));
await b.close(); process.exit(0);
