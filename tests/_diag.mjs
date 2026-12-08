import { open } from './lib.mjs';
const { b, p } = await open();
console.log(JSON.stringify(await p.evaluate(() => { const g = __g, S = g.S; g.startRun(111, 5); const hist = [];
 for (let i = 0; i < 9000 && !S.over; i++) { const ob = g.entities().filter(e => !['coin', 'pu'].includes(e.type) && e.s > S.s - 1 && e.s - S.s < 24 && e.m.visible).sort((a, b) => a.s - b.s);
  const bl = { '-1': false, '0': false, '1': false }; for (const x of ob) { if (x.type === 'block' || x.type === 'wall') bl[x.lane] = true; if (x.type === 'mover') { bl['-1'] = true; bl['0'] = true; } }
  const bar = ob.find(x => x.type === 'bar'); if (bar && bar.s - S.s < 8) g.act.down();
  if (bl[S.lane]) { const cand = [-1, 0, 1].filter(l => !bl[l]).sort((a, b) => Math.abs(a - S.lane) - Math.abs(b - S.lane))[0];
   if (cand !== undefined) { if (cand < S.lane) g.act.left(); else g.act.right(); } else { const blk = ob.find(x => x.type === 'block' && x.lane === S.lane); if (blk && blk.s - S.s < Math.max(6.5, S.speed * .3)) g.act.jump(); } }
  g.upd(1 / 30); hist.push([+S.s.toFixed(1), S.lane, +S.y.toFixed(2), +S.slide.toFixed(2), ob.map(x => x.type + x.lane + '@' + Math.round(x.s - S.s) + (x.type==='block'?'h'+x.h:'')).join(',')]); }
 return { over: S.over, s: S.s, hist: hist.slice(-14) }; })));
await b.close();
