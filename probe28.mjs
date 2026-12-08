import { open } from './tests/lib.mjs';
const { b, p } = await open();
const res = await p.evaluate(() => {
  const g = __g, S = g.S, out = [];
  const at = []; for (let lv = 1; lv <= 6; lv++) { let s = 0; while (s < 8000 && g.levelAt(s) !== lv) s += 5; at.push({ lv, s: s + 120 }); }
  for (const { lv, s } of at) {
    g.startRun(777, Math.max(0, s - 120)); g.advance(Math.min(120, s));
    for (let i = 0; i < 20; i++) { S.invul = 1e9; g.upd(1/30); }
    let mn = 1e9, mnE = null;
    for (const e of g.entities()) { if (e.s <= S.s + 8 || e.s > S.s + 160 || e.type === 'coin' || e.type === 'pu') continue; const t = (e.s - S.s) / Math.max(1, S.speed); if (t < mn) { mn = t; mnE = { t: e.type, lane: e.lane, d: +(e.s - S.s).toFixed(1) }; } }
    out.push({ level: lv, s: +S.s.toFixed(0), speed: +S.speed.toFixed(1), minSightSec: +mn.toFixed(2), worst: mnE, floor: +(0.55 + (0.35 - 0.55) * (g.levelAt(S.s) - 1) / 5).toFixed(2) });
  }
  return out;
});
console.log(JSON.stringify(res));
await b.close(); process.exit(0);
