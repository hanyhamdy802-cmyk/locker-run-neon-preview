// gameplayTests (p.27): safe bot must never die, naive bot must die at an obstacle. args: level(1-6) runs seconds seedBase
import { open, save, row } from './lib.mjs';
const L = +process.argv[2] || 1, RUNS = +process.argv[3] || 3, SECS = +process.argv[4] || 60, SB = +process.argv[5] || 100;
const LV = [0, 1000, 2500, 5000, 8000, 12000];
const { b, p } = await open(); const t0 = Date.now();
const safe = await p.evaluate(([L, RUNS, SECS, SB, LV]) => { const g = __g, S = g.S; const out = []; let tot = 0; /* bot v2: picks a free lane within the player's true horizon = speed x 1.2 m (the p24 readability guarantee, now enforced by the fairness gate), slides under bars, jumps only if no lane is free */
  for (let r = 0; r < RUNS; r++) { g.startRun(SB + r, LV[L - 1] + (L > 1 ? 5 : 0)); const s0 = S.s; const hist = []; let frames = 0, deaths = 0, coins0 = 0, minGapRatio = 1e9;
    for (let i = 0; i < SECS * 30 && !S.over; i++) { const ob = g.entities().filter(e => !['coin', 'pu'].includes(e.type) && e.s > S.s - 1 && e.s - S.s < Math.max(S.speed * 1.2, 1) && e.m.visible).sort((a, b) => a.s - b.s); const blocked = new Set(ob.filter(x => x.type === 'wall').map(x => x.lane)); const o = ob[0];
      const c0 = ob[0] ? ob[0].s : 0, grp0 = ob.filter(x => x.s - c0 < 3), nxt = ob.filter(x => x.s - c0 >= 3 && x.s - c0 < 24); const blN = { '-1': false, '0': false, '1': false }; for (const x of nxt) { if (x.type === 'block' || x.type === 'wall') blN[x.lane] = true; if (x.type === 'mover') { blN['-1'] = true; blN['0'] = true; } } /* bot v3: dodge the NEAREST cluster first (obstacles within 3 m of it), prefer a lane that is also free in the next cluster; v2 merged every obstacle in the horizon into one blocked set */
      const bl = { '-1': false, '0': false, '1': false }; for (const x of grp0) { if (x.type === 'block' || x.type === 'wall') bl[x.lane] = true; if (x.type === 'mover') { bl['-1'] = true; bl['0'] = true; } }
      const bar = grp0.find(x => x.type === 'bar'); if (bar && bar.s - S.s < 8) g.act.down();
      if (bl[S.lane]) { const cand = [-1, 0, 1].filter(l => !bl[l]).sort((a, b) => (blN[a] - blN[b]) || (Math.abs(a - S.lane) - Math.abs(b - S.lane)))[0];
        if (cand !== undefined) { if (cand < S.lane) g.act.left(); else g.act.right(); } else { const blk = ob.find(x => x.type === 'block' && x.lane === S.lane); if (blk && blk.s - S.s < Math.max(6.5, S.speed * .3)) g.act.jump(); } }
      hist.push({ lane: S.lane, s: S.s, v: S.speed }); g.upd(1 / 30); frames++; }
    let cause = null, inst = null; if (S.over) { const all = g.entities().filter(e => !['coin', 'pu'].includes(e.type)); const nr = all.sort((a, b) => Math.abs(a.s - S.s) - Math.abs(b.s - S.s))[0]; cause = nr ? `${nr.type}@lane${nr.lane} d=${(nr.s - S.s).toFixed(1)}m speed=${S.speed.toFixed(1)} y=${S.y.toFixed(2)} slide=${S.slide > 0}` : 'none';
      if (nr) { const grp = all.filter(e => Math.abs(e.s - nr.s) < 3); const bl = new Set(); for (const e of grp) { if (e.type === 'block' || e.type === 'wall') bl.add(e.lane); if (e.type === 'mover') { bl.add(-1); bl.add(0); } }
        const free = [-1, 0, 1].filter(l => !bl.has(l)); const h2 = hist[Math.max(0, hist.length - 61)]; const lane2 = h2 ? h2.lane : 0; const seen = nr.s - (hist.length ? hist[hist.length - 1].s : S.s);
        const need = free.length ? Math.min(...free.map(l => Math.abs(l - lane2))) * 2.4 : null;
        inst = { group: grp.map(e => e.type + '@' + e.lane).join(','), freeLanesAtObstacle: free, laneTwoSecondsBefore: lane2, freeLaneAvailable2sBefore: free.length > 0, lateralMetersNeeded2sBefore: need, botLookaheadM: +(S.speed * 1.2).toFixed(1), reactionSecAtBotLookahead: 1.2, speed: +S.speed.toFixed(1), level: S.level + 1 }; } }
    out.push({ seed: SB + r, died: S.over, cause, inst, dist: Math.round(S.s - s0), secs: +(frames / 30).toFixed(0), coins: S.coins }); tot += frames / 30; }
  return { out, tot }; }, [L, RUNS, SECS, SB, LV]);
const naive = await p.evaluate(([L, SB, LV]) => { const g = __g, S = g.S; const out = [];
  for (let r = 0; r < 8; r++) { g.startRun(SB + r, LV[L - 1] + (L > 1 ? 5 : 0)); const s0 = S.s; let i = 0; for (; i < 90 * 30 && !S.over; i++) g.upd(1 / 30);
    const near = g.entities().filter(e => !['coin', 'pu'].includes(e.type)).map(e => Math.abs(e.s - S.s)).sort((a, b) => a - b)[0];
    out.push({ died: S.over, dist: Math.round(S.s - s0), nearestObstacleM: near === undefined ? null : +near.toFixed(1) }); }
  return out; }, [L, SB, LV]);
const R = []; const T = (n, thr, worst, ok, note) => R.push(row('gameplayTests', n, thr, worst, ok, note));
const died = safe.out.filter(x => x.died);
T(`L${L}_safeBot_never_dies`, '0 deaths', `${died.length} of ${RUNS} runs died (${safe.tot.toFixed(0)} s played, deaths: ${died.map(x => x.seed + ' at ' + x.dist + 'm ' + x.cause).join('; ') || 'none'})`, died.length === 0, `spec: 100 runs x 300 s per level = 30000 s; executed ${safe.tot.toFixed(0)} s`);
T(`L${L}_runs_executed`, 'spec: 100 runs x 300 s', `${RUNS} runs x ${SECS} s`, RUNS >= 100 && SECS >= 300, 'reduced run on 1 CPU');
const nd = naive.filter(x => x.died), atObs = nd.filter(x => x.nearestObstacleM !== null && x.nearestObstacleM <= 3);
T(`L${L}_naiveBot_must_die`, 'all 8 runs die within 90 s', `${nd.length} of 8 died (dist ${naive.map(x => x.dist).join(',')})`, nd.length === 8);
T(`L${L}_naiveBot_dies_at_obstacle`, 'death within 3 m of an obstacle', `${atObs.length} of ${nd.length}`, nd.length > 0 && atObs.length === nd.length);
save(`gameplayTests_L${L}` + (process.argv[6] ? '_p' + process.argv[6] : ''), R, { ms: Date.now() - t0, safe: safe.out, naive }); await b.close();
