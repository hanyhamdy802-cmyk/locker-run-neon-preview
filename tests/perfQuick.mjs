import { open } from './lib.mjs';
const { b, p } = await open({ q: 'LOW' });
const r = await p.evaluate(() => {
  const g = __g, S = g.S, out = [];
  const LV = [0, 1000, 2500, 5000, 8000, 12000];
  for (let L = 1; L <= 6; L++) {
    g.startRun(7, LV[L - 1] + (L > 1 ? 5 : 0)); S.run = true; S.invul = 1e9;
    let calls = 0, tris = 0;
    for (let i = 0; i < 120; i++) { S.invul = 1e9; g.upd(1 / 30); if (i % 10 === 0) { g.render(); const inf = g.info(); calls = Math.max(calls, inf.calls); tris = Math.max(tris, inf.tris); } }
    out.push({ L, calls, tris, s: Math.round(S.s) });
  }
  return out;
});
console.log(JSON.stringify(r));
await b.close();
