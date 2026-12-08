import { open } from './lib.mjs';
const { b, p } = await open();
const r = await p.evaluate(() => {
  const g = __g, S = g.S;
  g.startRun(100, 0); S.run = true;
  for (let i = 0; i < 30 * 20; i++) g.upd(1 / 30);
  const all = g.entities().filter(e => !['coin', 'pu'].includes(e.type));
  const types = {}; for (const e of all) types[e.type] = (types[e.type] || 0) + 1;
  const ahead = all.filter(e => e.s - S.s > 0 && e.s - S.s < 60).sort((a, b) => a.s - b.s).slice(0, 12)
    .map(e => ({ type: e.type, lane: e.lane, d: +(e.s - S.s).toFixed(1), vis: e.m ? e.m.visible : null, keys: Object.keys(e).slice(0, 14) }));
  return { s: Math.round(S.s), types, ahead, sampleKeys: all[0] ? Object.keys(all[0]) : [] };
});
console.log(JSON.stringify(r, null, 1).slice(0, 3000));
await b.close();
