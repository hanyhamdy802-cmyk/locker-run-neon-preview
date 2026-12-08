import { open } from './tests/lib.mjs';
const { b, p } = await open();
const r = await p.evaluate(() => { const g = __g, S = g.S; const cnt = {}; let tot = 0;
  g.startRun(777, 0); g.advance(16000); for (let i = 0; i < 20; i++) { S.invul = 1e9; g.upd(1/30); }
  const seen = new Set(); for (const e of g.entities()) { if (e.type === 'coin' || e.type === 'pu') continue; const k = e.type + '@' + Math.round(e.s); if (seen.has(k)) continue; seen.add(k); const lv = g.levelAt(e.s) + 1; cnt[lv] = (cnt[lv] || 0) + 1; tot++; }
  return { perLevel: cnt, total: tot, gate: { ...g.gateStats, removedLog: undefined } }; });
console.log('COUNT', JSON.stringify(r));
await b.close(); process.exit(0);
