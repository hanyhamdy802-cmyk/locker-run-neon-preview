import { open } from './tests/lib.mjs';
const { b, p } = await open();
const res = await p.evaluate(() => {
  const g = __g, S = g.S, out = [];
  for (let lv = 0; lv < 6; lv++) {
    g.startRun(777, lv); g.advance(120);
    for (let i = 0; i < 20; i++) { S.invul = 1e9; g.upd(1/30); }
    const ents = g.entities ? g.entities() : [];
    let mn = 1e9, mnE = null;
    for (const e of ents) { if (e.s <= S.s + 8 || e.s > S.s + 140) continue; if (e.type === 'coin' || e.type === 'pu') continue; const t = (e.s - S.s) / Math.max(1, S.speed); if (t < mn) { mn = t; mnE = { t: e.type, lane: e.lane, d: +(e.s - S.s).toFixed(1) }; } }
    out.push({ level: lv + 1, speed: +S.speed.toFixed(1), minSightSec: +mn.toFixed(2), worst: mnE, reactFloor: g.level });
  }
  return out;
});
console.log(JSON.stringify(res));
await b.close(); process.exit(0);
