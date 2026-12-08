import { open } from './lib.mjs';
const { b, p } = await open();
console.log(JSON.stringify(await p.evaluate(() => { const g = __g, out = []; const t0 = performance.now(); for (let seed = 1; seed <= 300 && performance.now() - t0 < 60000; seed++) { g.startRun(seed); g.gen(7000); const P = g.pts(); let first = -1, mx = 0; for (let i = 0; i < 7000; i++) { const d = P[i].p.length(); if (d > mx) mx = d; if (first < 0 && d > 5000) { first = i * 2; break; } } if (first >= 0) out.push({ seed, firstS: first }); } return { found: out.slice(0, 8), n: out.length, secs: (performance.now() - t0) / 1000 }; })));
await b.close();
