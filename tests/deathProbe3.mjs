import { open } from './lib.mjs';
const { b, p } = await open();
const r = await p.evaluate(() => {
  const g = __g, S = g.S, LV = [0, 1000, 2500, 5000, 8000, 12000];
  g.startRun(147, 0); S.run = true;
  const WARN_S = 1.937; const logs = []; const hooked = new WeakSet();
  const hook = (e) => { if (!e.m || hooked.has(e.m)) return; hooked.add(e.m);
    let v = e.m.visible;
    try { Object.defineProperty(e.m, 'visible', { configurable: true, get() { return v; }, set(nv) { if (v && !nv) { const d = e.s - S.s; if (d > 1 && logs.length < 12) logs.push({ type: e.type, lane: e.lane, d: +d.toFixed(2), stack: (new Error().stack || '').split('\n').slice(1, 5).join(' | ') }); } v = nv; } }); } catch (err) { } };
  for (let i = 0; i < 30 * 400 && !S.over; i++) {
    const ents = g.entities(); for (const e of ents) if (e.type !== 'coin' && e.type !== 'pu') hook(e);
    const H = Math.max(WARN_S * S.speed, 20);
    const ob = ents.filter(e => !['coin', 'pu'].includes(e.type) && e.s > S.s - 1 && e.s - S.s < H && e.m.visible);
    const clear = { '-1': 1e9, '0': 1e9, '1': 1e9 };
    for (const e of ob) { const lanes = e.type === 'mover' ? [-1, 0] : (e.type === 'bar' ? [] : [e.lane]);
      for (const l of lanes) if (clear[l] !== undefined && e.s - S.s < clear[l]) clear[l] = e.s - S.s; }
    const bars = ob.filter(e => e.type === 'bar').sort((a, b) => a.s - b.s); const bar = bars[0];
    if (bar && (bar.s - S.s) / S.speed < 0.62 && S.slideCd <= 0) g.act.down();
    const mine = clear[S.lane];
    if (mine < H) {
      const cand = [-1, 0, 1].filter(l => l !== S.lane && clear[l] >= H).sort((a, b) => (Math.abs(a - S.lane) - Math.abs(b - S.lane)) || (clear[b] - clear[a]))[0];
      if (cand !== undefined) { if (cand < S.lane) g.act.left(); else g.act.right(); }
      else { const best = [-1, 0, 1].sort((a, b) => clear[b] - clear[a])[0];
        if (best !== S.lane) { if (best < S.lane) g.act.left(); else g.act.right(); }
        else if (mine < Math.max(7, S.speed * .32)) g.act.jump(); }
    }
    g.upd(1 / 30);
  }
  return { over: S.over, s: Math.round(S.s), logs };
});
console.log(JSON.stringify(r, null, 1));
await b.close();
