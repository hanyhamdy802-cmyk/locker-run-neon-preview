import { open } from './lib.mjs';
const { b, p } = await open();
const out = [];
for (const [SEED, L] of [[147, 1], [120, 2]]) {
  const r = await p.evaluate(([SEED, L]) => {
    const g = __g, S = g.S, LV = [0, 1000, 2500, 5000, 8000, 12000];
    g.startRun(SEED, LV[L - 1] + (L > 1 ? 5 : 0)); S.run = true;
    const WARN_S = 1.937; const invAhead = []; let frames = 0; const seen = new Set();
    const track = () => { for (const e of g.entities()) {
      if (['coin', 'pu'].includes(e.type) || !e.m) continue;
      if (e._lv === undefined) e._lv = e.m.visible;
      const v = e.m.visible;
      if (v !== e._lv) { if (e._lv && !v) { e._flipS = S.s; const d = e.s - S.s; if (d > 1 && !e._cnt) { e._cnt = 1; invAhead.push({ type: e.type, lane: e.lane, d: +d.toFixed(2), t: +(d / S.speed).toFixed(3) }); } } e._lv = v; } } };
    for (let i = 0; i < 30 * 400 && !S.over; i++) {
      const H = Math.max(WARN_S * S.speed, 20);
      const ob = g.entities().filter(e => !['coin', 'pu'].includes(e.type) && e.s > S.s - 1 && e.s - S.s < H && e.m.visible);
      const clear = { '-1': 1e9, '0': 1e9, '1': 1e9 };
      for (const e of ob) { const lanes = e.type === 'mover' ? [-1, 0] : (e.type === 'bar' ? [] : [e.lane]);
        for (const l of lanes) if (clear[l] !== undefined && e.s - S.s < clear[l]) clear[l] = e.s - S.s; }
      const bars = ob.filter(e => e.type === 'bar').sort((a, b) => a.s - b.s); const bar = bars[0];
      const canSlide = S.slideCd <= 0; const tBar = bar ? (bar.s - S.s) / S.speed : 1e9;
      if (bar && tBar > 0 && tBar < 0.62 && canSlide) g.act.down();
      const mine = clear[S.lane];
      if (mine < H) {
        const cand = [-1, 0, 1].filter(l => l !== S.lane && clear[l] >= H).sort((a, b) => (Math.abs(a - S.lane) - Math.abs(b - S.lane)) || (clear[b] - clear[a]))[0];
        if (cand !== undefined) { if (cand < S.lane) g.act.left(); else g.act.right(); }
        else { const best = [-1, 0, 1].sort((a, b) => clear[b] - clear[a])[0];
          if (best !== S.lane) { if (best < S.lane) g.act.left(); else g.act.right(); }
          else if (mine < Math.max(7, S.speed * .32)) g.act.jump(); }
      }
      g.upd(1 / 30); frames++; track();
      if (S.over) {
        const hit = g.entities().filter(e => !['coin', 'pu'].includes(e.type) && Math.abs(e.s - S.s) < 4 && e.m && !e.m.visible)
          .map(e => ({ type: e.type, lane: e.lane, d: +(e.s - S.s).toFixed(2), h: e.h, scaleY: e.m.scale.y, flipS: e._flipS === undefined ? null : Math.round(e._flipS), flipD: e._flipS === undefined ? null : +(e.s - e._flipS).toFixed(2), chunkEnd: Math.ceil((e.s) / 40) * 40, sRound: Math.round(e.s) }));
        return { over: S.over, frames, s: Math.round(S.s), level: S.level, speed: +S.speed.toFixed(1), hit, invAhead: invAhead.slice(0, 8), invCount: invAhead.length };
      }
    }
    return { over: S.over, frames, s: Math.round(S.s), invCount: invAhead.length, invAhead: invAhead.slice(0, 8) };
  }, [SEED, L]);
  out.push({ seed: SEED, L, ...r });
}
console.log(JSON.stringify(out, null, 1));
await b.close();
