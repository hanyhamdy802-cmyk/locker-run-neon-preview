import { open } from './lib.mjs';
const { b, p } = await open();
const res = await p.evaluate(() => {
  const g = __g, S = g.S, LV = [0, 1000, 2500, 5000, 8000, 12000];
  const drive = (limit) => {
    for (let i = 0; i < 30 * 600 && !S.over && S.s < limit; i++) {
      const ents = g.entities(); const H = Math.max(1.937 * S.speed, 20);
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
    }
  };
  const deaths = [];
  for (const [seed, L] of [[120, 1], [148, 1], [150, 1]]) {
    g.startRun(seed, LV[L - 1] + (L > 1 ? 5 : 0)); S.run = true; drive(1e9);
    const killer = g.entities().find(e => !['coin', 'pu'].includes(e.type) && Math.abs(e.s - S.s) < 1 && Math.abs((e.type === 'mover' ? e.x : e.lane * 2.4) - S.x) < 1.34);
    let k = null;
    if (killer) { const ch = g.chunks().find(c => c.ents.includes(killer));
      k = { type: killer.type, lane: killer.lane, vis: killer.m.visible, ci: ch ? ch.ci : null, pastEnd: ch ? +(killer.s - (ch.ci + 1) * 40).toFixed(2) : null, d: +(killer.s - S.s).toFixed(2) }; }
    deaths.push({ seed, L, over: S.over, s: Math.round(S.s), killer: k });
  }
  const freq = [];
  for (const seed of [147, 200, 300]) {
    g.startRun(seed, 0); S.run = true; S.invul = 1e9;
    let n = 0, maxD = 0, past = [];
    for (let i = 0; i < 30 * 400 && S.s < 6000; i++) {
      S.invul = 1e9; drive(1e9);
      for (const e of g.entities()) { if (e.type === 'coin' || e.type === 'pu' || !e.m) continue;
        if (e._v === undefined) { e._v = e.m.visible; continue; }
        if (e._v && !e.m.visible && e.s - S.s > 0.5) { n++; maxD = Math.max(maxD, e.s - S.s); const ch = g.chunks().find(c => c.ents.includes(e)); if (ch) past.push(+(e.s - (ch.ci + 1) * 40).toFixed(1)); }
        e._v = e.m.visible; }
    }
    freq.push({ seed, s: Math.round(S.s), ghosts: n, perKm: +(n / (S.s / 1000)).toFixed(2), maxAheadM: +maxD.toFixed(2), pastEnd: past.slice(0, 10) });
  }
  return { deaths, freq };
});
console.log(JSON.stringify(res, null, 1));
await b.close();
