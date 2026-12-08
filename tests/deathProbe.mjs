import { open } from './lib.mjs';
const { b, p } = await open();
const SEED = +process.argv[2] || 147, L = +process.argv[3] || 1, START = +process.argv[4] || 0;
const r = await p.evaluate(([SEED, L, START]) => {
  const g = __g, S = g.S, LV = [0, 1000, 2500, 5000, 8000, 12000];
  g.startRun(SEED, LV[L - 1] + (L > 1 ? 5 : 0) + START); S.run = true;
  const WARN_S = 1.937; let frames = 0; const near = [];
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
    g.upd(1 / 30); frames++;
    if (S.over) {
      const all = g.entities().filter(e => !['coin', 'pu'].includes(e.type));
      near.push(...all.filter(e => Math.abs(e.s - S.s) < 8).map(e => ({ type: e.type, lane: e.lane, d: +(e.s - S.s).toFixed(2), vis: e.m ? e.m.visible : null, h: e.h, x: e.x })));
      near.push({ player: { lane: S.lane, x: +S.x.toFixed(2), y: +S.y.toFixed(2), speed: +S.speed.toFixed(1), s: Math.round(S.s) }, frames });
      break;
    }
  }
  return { over: S.over, frames, s: Math.round(S.s), near };
}, [SEED, L, START]);
console.log(JSON.stringify(r, null, 1));
await b.close();
