// obstacle spacing and reaction time measured DURING forward play (entities only hold the resident chunks, so gaps are
// collected while the player advances, not after a teleport). Airborne reach uses the live jump constants.
import { open } from './lib.mjs';
import fs from 'fs';
const { b, p } = await open({ w: 450, h: 800, q: 'LOW' });
const out = await p.evaluate(() => {
  const LV = [0, 1000, 2500, 5000, 8000, 12000], res = [];
  const G = __g.GameConfig, air = 2 * G.jumpVelocity / G.gravity; // 0.760 s of airtime
  for (let l = 0; l < 6; l++) {
    const start = LV[l] + (l ? 5 : 0);
    __g.startRun(77, start); const S = __g.S; S.run = true;
    const seen = new Map();
    for (let i = 0; i < 1800; i++) { S.invul = 1e9; __g.upd(1 / 60); for (const e of __g.entities()) if (!['coin', 'pu'].includes(e.type) && e.s > start + 1) seen.set(e.s.toFixed(1), e.s); }
    const ss = [...seen.values()].sort((a, c) => a - c);
    let minGap = 1e9, minT = 1e9, tight = 0, unreachable = 0, n = 0;
    for (let i = 1; i < ss.length; i++) { const g = ss[i] - ss[i - 1]; if (g <= 0 || g > 200) continue; n++;
      const v = __g.speedAt(ss[i]); const t = g / v; if (g < minGap) minGap = g; if (t < minT) minT = t; if (g < v * air) tight++; if (g < 8) unreachable++; }
    res.push({ level: l + 1, obstacles: ss.length, pairs: n, minGap: +minGap.toFixed(2), minTimeToNext: +minT.toFixed(2), tighterThanOneJump: tight, under8m: unreachable, speedEnd: +__g.speedAt(S.s).toFixed(1), airtime: +air.toFixed(3) });
  }
  return res;
});
console.log(JSON.stringify(out, null, 1));
fs.writeFileSync('reports/results/gapRun.json', JSON.stringify(out, null, 1));
await b.close();
