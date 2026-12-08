import { open } from './lib.mjs';
const { b, p } = await open();
const r = await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(147, 0); S.run = true;
  const WARN_S = 1.937; let flip = null;
  for (let i = 0; i < 30 * 400 && !S.over; i++) {
    const ents = g.entities();
    const H = Math.max(WARN_S * S.speed, 20);
    const ob = ents.filter(e => !['coin', 'pu'].includes(e.type) && e.s > S.s - 1 && e.s - S.s < H && e.m.visible);
    const clear = { '-1': 1e9, '0': 1e9, '1': 1e9 };
    for (const e of ob) { const lanes = e.type === 'mover' ? [-1, 0] : (e.type === 'bar' ? [] : [e.lane]);
      for (const l of lanes) if (clear[l] !== undefined && e.s - S.s < clear[l]) clear[l] = e.s - S.s; }
    const bars = ob.filter(e => e.type === 'bar').sort((a, b) => a.s - b.s); const bar = bars[0];
    if (bar && (bar.s - S.s) / S.speed < 0.62 && S.slideCd <= 0) g.act.down();
    const mine = clear[S.lane];
    if (mine < H) { const cand = [-1, 0, 1].filter(l => l !== S.lane && clear[l] >= H).sort((a, b) => (Math.abs(a - S.lane) - Math.abs(b - S.lane)) || (clear[b] - clear[a]))[0];
      if (cand !== undefined) { if (cand < S.lane) g.act.left(); else g.act.right(); }
      else { const best = [-1, 0, 1].sort((a, b) => clear[b] - clear[a])[0]; if (best !== S.lane) { if (best < S.lane) g.act.left(); else g.act.right(); } else if (mine < Math.max(7, S.speed * .32)) g.act.jump(); } }
    g.upd(1 / 30);
    for (const e of g.entities()) { if (e.type === 'coin' || e.type === 'pu' || !e.m) continue;
      if (e._v === undefined) { e._v = e.m.visible; continue; }
      if (e._v && !e.m.visible && e.s - S.s > 0.5 && !flip) {
        const ch = g.chunks().find(c => c.ents.includes(e));
        flip = { type: e.type, lane: e.lane, eS: +e.s.toFixed(2), pS: +S.s.toFixed(2), d: +(e.s - S.s).toFixed(2), ci: ch ? ch.ci : null, chunkEnd: ch ? (ch.ci + 1) * 40 : null, culledNow: ch ? ((ch.ci + 1) * 40 < S.s) : null, pastEnd: ch ? +(e.s - (ch.ci + 1) * 40).toFixed(2) : null };
      }
      e._v = e.m.visible; }
  }
  const killer = g.entities().find(e => !['coin', 'pu'].includes(e.type) && Math.abs(e.s - S.s) < 1 && Math.abs((e.type === 'mover' ? e.x : e.lane * 2.4) - S.x) < 1.34);
  let k = null;
  if (killer) { const ch = g.chunks().find(c => c.ents.includes(killer));
    k = { type: killer.type, lane: killer.lane, meshVisible: killer.m.visible, parentVisible: killer.m.parent ? killer.m.parent.visible : null, ci: ch ? ch.ci : null, chunkEnd: ch ? (ch.ci + 1) * 40 : null, pastEnd: ch ? +(killer.s - (ch.ci + 1) * 40).toFixed(2) : null, d: +(killer.s - S.s).toFixed(2), playerX: +S.x.toFixed(2), playerLane: S.lane }; }
  return { over: S.over, s: Math.round(S.s), speed: +S.speed.toFixed(1), flip, killer: k };
});
console.log(JSON.stringify(r, null, 1));
await b.close();
