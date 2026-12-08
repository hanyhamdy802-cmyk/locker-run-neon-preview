// regressionTests: an obstacle must never be hidden from the screen while it is still ahead of the player and still
// collidable. cullBehind used to hide a whole chunk's non-road children the moment the player crossed the chunk end,
// but a pattern can place an entity past its own chunk end (twoSlot: so + 18), so the obstacle vanished 0.65-3.96 m
// before impact. Seeds 147 (6,123 m) and 150 (6,284 m) died on exactly that in gameplay v4.
import { open, save, row } from './lib.mjs';
const { b, p } = await open();
const res = await p.evaluate(() => {
  const g = __g, S = g.S, out = [];
  const LIMIT = 6400;
  for (const seed of [147, 150]) {
    g.startRun(seed, 0); S.run = true; S.invul = 1e9;
    let frames = 0; const ghosts = []; const collideInvisible = [];
    for (let i = 0; i < 30 * 600 && S.s < LIMIT; i++) {
      S.invul = 1e9;
      const ents = g.entities();
      // bot v4 steering (same as gameplay v4) so the run reaches the two known spots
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
      for (const e of g.entities()) {
        if (e.type === 'coin' || e.type === 'pu' || !e.m) continue;
        if (e._v === undefined) { e._v = e.m.visible; continue; }
        if (e._v && !e.m.visible) { const d = e.s - S.s; if (d > 0.5) ghosts.push({ type: e.type, lane: e.lane, atM: Math.round(S.s), aheadM: +d.toFixed(2) }); }
        e._v = e.m.visible;
        const ex = e.type === 'mover' ? e.x : e.lane * 2.4, wid = e.type === 'bar' ? 99 : 2.4 * .43;
        if (!e.m.visible && Math.abs(e.s - S.s) < e.d / 2 + .35 && Math.abs(ex - S.x) < wid + .3) collideInvisible.push({ type: e.type, lane: e.lane, atM: Math.round(S.s) });
      }
    }
    out.push({ seed, reachedM: Math.round(S.s), frames, ghosts: ghosts.length, collideInvisible: collideInvisible.length, sample: ghosts.slice(0, 5) });
  }
  return out;
});
console.log(JSON.stringify(res));
const g = res.reduce((a, r) => a + r.ghosts, 0), ci = res.reduce((a, r) => a + r.collideInvisible, 0);
const rows = [
  row('regressionTests', 'obstacle_never_hidden_while_ahead', '0 obstacle meshes hidden while still >0.5 m ahead of the player (seeds 147 and 150, 0-6400 m)',
    `${g} hidden-while-ahead over seeds ${res.map(r => r.seed + ': ' + r.ghosts + ' up to ' + r.reachedM + ' m' + (r.sample.length ? ' e.g. ' + JSON.stringify(r.sample[0]) : '')).join(' | ')}`, g === 0),
  row('regressionTests', 'no_invisible_collidable_obstacle', '0 frames where an invisible obstacle is inside the collision window of the player',
    `${ci} frames`, ci === 0),
];
for (const r of rows) console.log(r.status, r.name, '|', r.worst);
save('regressionTests', rows, { bot: 'v4', range: '0-6400 m', seeds: [147, 150] });
await b.close();
