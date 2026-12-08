import { open } from './lib.mjs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.waitForFunction(() => window.__avatar, { timeout: 90000 });
const r = await p.evaluate(() => {
  const g = __g; g.startRun(7, 12500);
  const pts = g.pts(); const out = [];
  for (let s = 12500; s < 12600; s += 10) { const q = pts[Math.floor(s / 2.0)] || null; out.push({ s, kind: q && q.kind, intense: q && q.intense }); }
  return { speed6: g.speedAt(12500), speed4: g.speedAt(5600), speed1: g.speedAt(120), pts: out };
});
console.log(JSON.stringify(r));
await b.close();
