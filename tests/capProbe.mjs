import { open } from './lib.mjs';
const { b, p } = await open({ w: 720, h: 1280 });
const r = await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 0); S.run = true; S.invul = 999;
  const t = [];
  for (let k = 0; k < 6; k++) { const t0 = performance.now(); S.invul = 999; g.upd(1 / 60); g.upd(1 / 60); g.render(); t.push(+(performance.now() - t0).toFixed(0)); }
  return t;
});
console.log('sim+render ms per frame (720x1280):', r);
for (const kind of ['png', 'jpeg']) {
  const t0 = Date.now();
  for (let i = 0; i < 4; i++) await p.screenshot(kind === 'png' ? { path: `/tmp/probe_${i}.png` } : { path: `/tmp/probe_${i}.jpg`, type: 'jpeg', quality: 95 });
  console.log(kind, 'screenshot ms each', ((Date.now() - t0) / 4).toFixed(0));
}
await b.close();
