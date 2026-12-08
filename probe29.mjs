import { open } from './tests/lib.mjs';
const { b, p } = await open();
const res = await p.evaluate(() => {
  const g = __g, S = g.S, out = [];
  for (let lv = 0; lv <= 5; lv++) {
    let s0 = 0; while (s0 < 9000 && g.levelAt(s0) !== lv) s0 += 4;
    if (s0 >= 9000) { out.push({ level: lv + 1, err: 'band not found' }); continue; }
    g.startRun(777, 0); g.advance(s0 + 100);
    for (let i = 0; i < 20; i++) { S.invul = 1e9; g.upd(1/30); }
    let mn = 1e9, mnE = null, cnt = 0;
    for (const e of g.entities()) { if (e.s <= S.s + 8 || e.s > S.s + 160 || e.type === 'coin' || e.type === 'pu') continue; cnt++; const t = (e.s - S.s) / Math.max(1, S.speed); if (t < mn) { mn = t; mnE = { t: e.type, lane: e.lane, d: +(e.s - S.s).toFixed(1) }; } }
    const lvl = g.levelAt(S.s) + 1;
    out.push({ level: lvl, s: +S.s.toFixed(0), speed: +S.speed.toFixed(1), n: cnt, minSightSec: +mn.toFixed(2), worst: mnE, floor: +(0.55 + (0.35 - 0.55) * (lvl - 1) / 5).toFixed(2) });
  }
  return out;
});
console.log(JSON.stringify(res));
await b.close(); process.exit(0);
