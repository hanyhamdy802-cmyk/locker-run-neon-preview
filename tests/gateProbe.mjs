import { open } from './lib.mjs';
const { b, p } = await open({ w: 450, h: 800, q: 'LOW' });
const out = await p.evaluate(() => {
  const LV = [0, 1000, 2500, 5000, 8000, 12000], res = [];
  for (const l of [3, 4, 5]) {
    const start = LV[l] + 5; __g.gateStats.removed = 0; __g.gateStats.spacingRemoved = 0; __g.gateStats.checked = 0;
    __g.startRun(77, start); const S = __g.S; S.run = true;
    const seen = new Set(); let chunks = 0;
    for (let i = 0; i < 1800; i++) { S.invul = 1e9; __g.upd(1 / 60); for (const e of __g.entities()) if (!['coin', 'pu'].includes(e.type) && e.s > start + 1) seen.add(e.s.toFixed(1)); }
    res.push({ level: l + 1, kept: seen.size, sightRemoved: __g.gateStats.removed, spacingRemoved: __g.gateStats.spacingRemoved, checked: __g.gateStats.checked, dist: Math.round(S.s - start), chunksBuilt: __g.chunks().length });
  }
  return res;
});
console.log(JSON.stringify(out));
await b.close();
