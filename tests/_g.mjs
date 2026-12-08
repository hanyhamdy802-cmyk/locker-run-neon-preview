import { open } from './lib.mjs';
const { b, p } = await open();
p.on('console', m => console.log('C', m.text().slice(0, 300)));
await Promise.race([p.evaluate(() => { const g = __g; g.startRun(7); g.S.run = true; let mx = 0, n100 = 0, t0 = performance.now(); for (let i = 0; i < 36000; i++) { g.S.invul = 1e9; const t = performance.now(); g.upd(1/60); const d = performance.now() - t; if (d > mx) mx = d; if (d > 100) { n100++; console.log('upd>100ms', i, g.S.s | 0, d | 0); } if (i % 6000 === 0) console.log('i', i, g.S.s | 0, 'wall', (performance.now() - t0) | 0, 'maxUpd', mx | 0); } console.log('done maxUpd', mx | 0, 'n100', n100, 'wall', (performance.now() - t0) | 0, 's', g.S.s | 0, 'reb', g.rebases()); }), new Promise(r => setTimeout(r, 90000))]);
await b.close();
