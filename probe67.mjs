import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 90000 }).catch(() => {});
await p.evaluate(() => { const g = __g, S = g.S; g.startRun(7, 0); S.run = true; for (let i = 0; i < 150; i++) { S.invul = 1e9; g.upd(1 / 60); } S.pu.boostT = 0; S.pu.shield = 0; S.invul = 0; window.__rigPose = null; g.upd(1 / 60); g.render(); });
const names = ['ride', 'leanL', 'leanR', 'ollie', 'high', 'slide', 'crash', 'getup'];
for (const n of names) {
  const ok = await p.evaluate(nn => { const R = window.__rig; const ok = R.setPose(nn); R.snap(); window.__g.render(); return ok; }, n);
  await p.screenshot({ path: `/downloads/rig_${n}.png` });
  console.log(n, ok);
}
await b.close(); process.exit(0);
