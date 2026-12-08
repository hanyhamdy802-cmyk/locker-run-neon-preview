// barGap: how close can two road-wide bars get in the generator? Records every bar the player passes over a long run
// per level, then reports the minimum gap in metres and in seconds at the local speed. Slide = 0.7 s, cooldown = 0.8 s,
// so two bars need at least 0.8 s between them for the player to slide under both.
import { open } from './lib.mjs';
import fs from 'fs';
const { b, p } = await open();
const LV = [0, 1000, 2500, 5000, 8000, 12000];
const out = [];
for (const L of [1, 2, 3, 4, 5, 6]) {
  const r = await p.evaluate(([L, LV]) => {
    const g = __g, S = g.S; const bars = new Map();
    g.startRun(7, LV[L - 1] + (L > 1 ? 5 : 0)); S.run = true; S.invul = 1e9;
    const start = S.s; let frames = 0;
    for (; frames < 30 * 900 && S.s - start < 20000; frames++) {
      for (const e of g.entities()) if (e.type === 'bar' && e.s > S.s) { const k = Math.round(e.s * 10); if (!bars.has(k)) bars.set(k, +S.speed.toFixed(2)); }
      S.invul = 1e9; g.upd(1 / 30);
    }
    const arr = [...bars.entries()].map(([k, v]) => ({ s: k / 10, v })).sort((a, b) => a.s - b.s);
    const gaps = [];
    for (let i = 1; i < arr.length; i++) { const dm = arr[i].s - arr[i - 1].s; const v = Math.max(arr[i].v, arr[i - 1].v); gaps.push({ dm: +dm.toFixed(1), dt: +(dm / v).toFixed(2), v, s: arr[i].s }); }
    gaps.sort((a, b) => a.dt - b.dt);
    return { level: L, bars: arr.length, dist: Math.round(S.s - start), frames, minM: gaps.length ? gaps[0].dm : null, minT: gaps.length ? gaps[0].dt : null, worst: gaps.slice(0, 4), under08: gaps.filter(x => x.dt < 0.8).length };
  }, [L, LV]);
  console.log(JSON.stringify(r));
  out.push(r);
}
fs.writeFileSync('reports/results/barGaps.json', JSON.stringify({ name: 'barGaps', date: new Date().toISOString(), meta: { note: 'consecutive road-wide bars: gap in metres and seconds at the local speed; slide 0.7 s + 0.8 s cooldown needs >= 0.8 s between bars' }, rows: out }, null, 1));
await b.close();
