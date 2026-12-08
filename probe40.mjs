import { open } from './tests/lib.mjs';
const { b, p } = await open();
const r = await p.evaluate(() => {
  const g = __g, S = g.S; const out = {};
  for (const mode of ['linear', 'exponential']) {
    window.__linRamp = mode === 'linear';
    g.startRun(7, 0); S.run = true; if (mode === 'exponential') { S.mul = 0; S.speed = 0; }
    const marks = {}; let t = 0;
    for (let i = 0; i < 180; i++) { S.invul = 1e9; g.upd(1/60); t += 1/60;
      for (const m of [0.5, 1.0, 2.0]) if (!marks[m] && t >= m - 1e-9) marks[m] = +(S.speed / g.speedAt(S.s)).toFixed(3);
      if (t >= 2.05) break; }
    out[mode] = { pctAt: marks, topSpeedAt2s: +S.speed.toFixed(2), levelTop: +g.speedAt(S.s).toFixed(2) };
  }
  window.__linRamp = true;
  return out;
});
console.log(JSON.stringify(r));
await b.close(); process.exit(0);
