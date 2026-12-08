// gameplayTests v4 (p.27): safe bot must never die, naive bot must die at an obstacle.
// Bot v4 vs v3: v3 looked ahead speed x 1.2 m and only checked the next cluster within 24 m, so at 27-35 m/s it
// sometimes moved into a lane blocked 30-40 m later and could not get out. v4 uses only what the player can see:
//   - horizon = the game's own warning horizon, 1.937 s x speed (F6_obstacleReadability guarantees every obstacle is
//     readable at >= 1.937 s), never a number chosen to keep the bot alive;
//   - a lane is entered only if it stays clear for that whole horizon;
//   - obstacles come from the rendered scene only (mesh visible), never from generator data;
//   - the game has no brake action (speed is fixed by the level profile), so when every lane is blocked the bot
//     records `brake: unavailable` and picks the lane with the largest clearance. It never fakes a slow-down.
// Game code, physics, generator and speeds are untouched: this is the measuring tool, not the game.
// args: level(1-6) runs seconds seedBase part
import { open, save, row } from './lib.mjs';
import fs from 'fs';
import { execSync } from 'child_process';
const L = +process.argv[2] || 1, RUNS = +process.argv[3] || 3, SECS = +process.argv[4] || 60, SB = +process.argv[5] || 100, PART = +process.argv[6] || 1;
const LV = [0, 1000, 2500, 5000, 8000, 12000];
const { b, p } = await open(); const t0 = Date.now();
const safe = await p.evaluate(([L, RUNS, SECS, SB, LV]) => { const g = __g, S = g.S; const out = []; let tot = 0;
  const WARN_S = 1.937;   // p24 readability guarantee, measured in F6_obstacleReadability
  for (let r = 0; r < RUNS; r++) { g.startRun(SB + r, LV[L - 1] + (L > 1 ? 5 : 0)); const s0 = S.s; let frames = 0;
    const dec = []; let braked = 0;
    for (let i = 0; i < SECS * 30 && !S.over; i++) {
      const H = Math.max(WARN_S * S.speed, 20);
      const ob = g.entities().filter(e => !['coin', 'pu'].includes(e.type) && e.s > S.s - 1 && e.s - S.s < H && e.m.visible);
      const clear = { '-1': 1e9, '0': 1e9, '1': 1e9 };
      for (const e of ob) { const lanes = e.type === 'mover' ? [-1, 0] : (e.type === 'bar' ? [] : [e.lane]);
        for (const l of lanes) if (clear[l] !== undefined && e.s - S.s < clear[l]) clear[l] = e.s - S.s; }
      const bar = ob.filter(e => e.type === 'bar' && e.lane === S.lane).sort((a, b) => a.s - b.s)[0];
      if (bar && bar.s - S.s < 9) g.act.down();
      const mine = clear[S.lane];
      if (mine < H) {
        const cand = [-1, 0, 1].filter(l => l !== S.lane && clear[l] >= H).sort((a, b) => (Math.abs(a - S.lane) - Math.abs(b - S.lane)) || (clear[b] - clear[a]))[0];
        if (cand !== undefined) { if (cand < S.lane) g.act.left(); else g.act.right();
          if (dec.length < 6 || true) { dec.push({ frame: i, speed: +S.speed.toFixed(1), lane: S.lane, horizon: +H.toFixed(1), clear: { '-1': Math.round(clear['-1']), '0': Math.round(clear['0']), '1': Math.round(clear['1']) }, action: 'lane ' + cand }); if (dec.length > 6) dec.shift(); } }
        else { // every lane blocked to the horizon: the game has no brake action, so take the largest clearance and say so
          braked++; const best = [-1, 0, 1].sort((a, b) => clear[b] - clear[a])[0];
          if (best !== S.lane) { if (best < S.lane) g.act.left(); else g.act.right(); }
          else if (mine < Math.max(7, S.speed * .32)) g.act.jump();
          dec.push({ frame: i, speed: +S.speed.toFixed(1), lane: S.lane, horizon: +H.toFixed(1), clear: { '-1': Math.round(clear['-1']), '0': Math.round(clear['0']), '1': Math.round(clear['1']) }, action: 'brake: unavailable (no brake input), largest clearance lane ' + best }); if (dec.length > 6) dec.shift(); }
      }
      g.upd(1 / 30); frames++;
    }
    let cause = null, inst = null; if (S.over) { const all = g.entities().filter(e => !['coin', 'pu'].includes(e.type)); const nr = all.sort((a, b) => Math.abs(a.s - S.s) - Math.abs(b.s - S.s))[0]; cause = nr ? `${nr.type}@lane${nr.lane} d=${(nr.s - S.s).toFixed(1)}m speed=${S.speed.toFixed(1)} y=${S.y.toFixed(2)} slide=${S.slide > 0}` : 'none';
      if (nr) { const grp = all.filter(e => Math.abs(e.s - nr.s) < 3); const bl = new Set(); for (const e of grp) { if (e.type === 'block' || e.type === 'wall') bl.add(e.lane); if (e.type === 'mover') { bl.add(-1); bl.add(0); } }
        inst = { group: grp.map(e => e.type + '@' + e.lane).join(','), freeLanesAtObstacle: [-1, 0, 1].filter(l => !bl.has(l)), warningDistanceM: +(1.937 * S.speed).toFixed(1), lastDecisions: dec.slice(-3) }; } }
    out.push({ seed: SB + r, died: S.over, cause, inst, dist: Math.round(S.s - s0), secs: +(frames / 30).toFixed(0), coins: S.coins, brakeFrames: braked }); tot += frames / 30; }
  return { out, tot }; }, [L, RUNS, SECS, SB, LV]);
const naive = await p.evaluate(([L, SB, LV]) => { const g = __g, S = g.S; const out = [];
  for (let r = 0; r < 8; r++) { g.startRun(SB + r, LV[L - 1] + (L > 1 ? 5 : 0)); const s0 = S.s; let i = 0; for (; i < 90 * 30 && !S.over; i++) g.upd(1 / 30);
    const near = g.entities().filter(e => !['coin', 'pu'].includes(e.type)).map(e => Math.abs(e.s - S.s)).sort((a, b) => a - b)[0];
    out.push({ died: S.over, dist: Math.round(S.s - s0), nearestObstacleM: near === undefined ? null : +near.toFixed(1) }); }
  return out; }, [L, SB, LV]);
const R = []; const T = (n, thr, worst, ok, note) => R.push(row('gameplayTestsV4', n, thr, worst, ok, note));
const died = safe.out.filter(x => x.died);
T(`L${L}_safeBot_never_dies`, '0 deaths', `${died.length} of ${RUNS} runs died (${safe.tot.toFixed(0)} s played, deaths: ${died.map(x => x.seed + ' at ' + x.dist + 'm ' + x.cause).join('; ') || 'none'})`, died.length === 0, 'bot v4: horizon 1.937 s x speed, lane must stay clear for the whole horizon, rendered obstacles only; spec: 100 runs x 300 s per level');
T(`L${L}_runs_executed`, 'spec: 100 runs x 300 s', `${RUNS} runs x ${SECS} s (part ${PART})`, false, 'per part; the merged file holds the total');
const nd = naive.filter(x => x.died), atObs = nd.filter(x => x.nearestObstacleM !== null && x.nearestObstacleM <= 3);
T(`L${L}_naiveBot_must_die`, 'all 8 runs die within 90 s', `${nd.length} of 8 died (dist ${naive.map(x => x.dist).join(',')})`, nd.length === 8);
T(`L${L}_naiveBot_dies_at_obstacle`, 'death within 3 m of an obstacle', `${atObs.length} of ${nd.length}`, nd.length > 0 && atObs.length === nd.length);
console.log(R.map(r => `${r.status.padEnd(8)} ${r.name} | ${r.worst.slice(0, 220)}`).join('\n'));
fs.mkdirSync('reports/results', { recursive: true });
const commit = (() => { try { return execSync('git rev-parse --short HEAD').toString().trim(); } catch (e) { return 'unknown'; } })();
fs.writeFileSync(`reports/results/gameplayV4_L${L}_p${PART}.json`, JSON.stringify({ name: 'gameplayTestsV4', date: new Date().toISOString(), meta: { commit, ms: Date.now() - t0, safe: safe.out, naive, bot: 'v4' }, rows: R }, null, 1));
await b.close();
