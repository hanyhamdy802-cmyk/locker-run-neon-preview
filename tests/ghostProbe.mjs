import { open } from './lib.mjs';
const { b, p } = await open();
// A) ghost count: obstacle hidden while still ahead of the player, god mode so no death
const A = await p.evaluate(([seeds, dist]) => {
  const g = __g, S = g.S; const res = [];
  for (const seed of seeds) {
    g.startRun(seed, 0); S.run = true; S.invul = 1e9;
    let ghosts = [], frames = 0; const hooked = new WeakSet();
    for (let i = 0; i < 30 * 600 && S.s < dist; i++) {
      S.invul = 1e9;
      const ents = g.entities();
      for (const e of ents) { if (e.type === 'coin' || e.type === 'pu' || !e.m || hooked.has(e.m)) continue; hooked.add(e.m);
        let v = e.m.visible; const self = e;
        try { Object.defineProperty(self.m, 'visible', { configurable: true, get() { return v; }, set(nv) { if (v && !nv) { const d = self.s - S.s; if (d > 0.5 && ghosts.length < 4000) ghosts.push({ t: self.type, d: +d.toFixed(2), bnd: +(S.s % 40).toFixed(2), lane: self.lane }); } v = nv; } }); } catch (err) { } }
      const H = Math.max(1.937 * S.speed, 20);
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
      g.upd(1 / 30); frames++;
    }
    const byType = {}; for (const q of ghosts) byType[q.t] = (byType[q.t] || 0) + 1;
    const onBnd = ghosts.filter(q => q.bnd < 1.2).length;
    res.push({ seed, s: Math.round(S.s), level: S.level, ghosts: ghosts.length, perKm: +(ghosts.length / (S.s / 1000)).toFixed(2), byType, onBoundary: onBnd, maxD: Math.max(0, ...ghosts.map(q => q.d)), sample: ghosts.slice(0, 6) });
  }
  return res;
}, [[147, 200, 300], 12000]);
console.log('A ' + JSON.stringify(A, null, 1));
await b.close();
