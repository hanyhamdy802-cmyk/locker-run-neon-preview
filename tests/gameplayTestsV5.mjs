// gameplayTests v5 (p.27): safe bot must never die, naive bot must die at an obstacle.
// Bot history: v3 looked ahead speed x 1.2 m and only checked the next cluster within 24 m (blind at 27-35 m/s).
// v4 used the game's own warning horizon (1.937 s x speed) and rendered obstacles only, but two kinds of death stayed:
//   (a) obstacles hidden by the game (a real game bug, fixed in the game, not here: seeds 147/150 - regressionTests),
//   (b) the bot switched lanes so late that it passed through a block in the lane it was leaving (seeds 120/148: it was
//       in a lane with a block 2-3 m ahead and changed lane instead of clearing the block).
// v5 keeps v4's information rules (rendered scene only, horizon = 1.937 s x speed, no generator data, no brake invented)
// and fixes only (b), as a tool improvement:
//   - a lane change is only started if it can finish before the bot reaches the obstacle in the lane it is leaving
//     (change room = speed x 0.28 s + 1.2 m, the lateral lerp plus the block half-depth);
//   - if that room is not there and the obstacle in the lane is a block, the bot jumps instead. This is legal by the
//     game's own collision rule (a block is skipped while S.y > e.h - .1) and only when the player is grounded
//     (S.y <= .05), which is exactly when act.jump() does anything;
//   - a lane change locks for 3 frames so the bot cannot flicker between lanes.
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
    const dec = []; let braked = 0, jumps = 0, lockUntil = -1;
    for (let i = 0; i < SECS * 30 && !S.over; i++) {
      const H = Math.max(WARN_S * S.speed, 20);
      const ob = g.entities().filter(e => !['coin', 'pu'].includes(e.type) && e.s > S.s - 1 && e.s - S.s < H && e.m.visible);
      const clear = { '-1': 1e9, '0': 1e9, '1': 1e9 };
      for (const e of ob) { const lanes = e.type === 'mover' ? [-1, 0] : (e.type === 'bar' ? [] : [e.lane]);
        for (const l of lanes) if (clear[l] !== undefined && e.s - S.s < clear[l]) clear[l] = e.s - S.s; }
      // a bar is road-wide, not per-lane: the generator stores lane 0 and the collision test uses a width of 99 (all
      // lanes), so the only way past is a slide. Slide so the 0.7 s slide window covers the crossing: start it when the
      // time to the bar is under 0.62 s. S.slideCd is the player's own cooldown, not hidden information.
      const bars = ob.filter(e => e.type === 'bar').sort((a, b) => a.s - b.s);
      const bar = bars[0];
      const canSlide = S.slideCd <= 0;
      const tBar = bar ? (bar.s - S.s) / S.speed : 1e9;
      if (bar && tBar > 0 && tBar < 0.62 && canSlide) g.act.down();
      const mine = clear[S.lane];
      const changeRoom = S.speed * 0.28 + 1.2;   // lateral lerp + block half depth: a lane change must finish inside this
      const log = (action) => { dec.push({ frame: i, speed: +S.speed.toFixed(1), lane: S.lane, horizon: +H.toFixed(1), clear: { '-1': Math.round(clear['-1']), '0': Math.round(clear['0']), '1': Math.round(clear['1']) }, room: Math.round(changeRoom), action }); if (dec.length > 6) dec.shift(); };
      if (mine < H) {
        const cand = [-1, 0, 1].filter(l => l !== S.lane && clear[l] >= H).sort((a, b) => (Math.abs(a - S.lane) - Math.abs(b - S.lane)) || (clear[b] - clear[a]))[0];
        const blocked = ob.filter(e => (e.type === 'mover' ? [-1, 0].includes(S.lane) : e.lane === S.lane) && e.type !== 'bar').sort((a, b) => a.s - b.s)[0];
        const jumpable = blocked && blocked.type === 'block' && S.y <= .05 && S.slideCd <= 0 && mine < changeRoom;
        if (jumpable) { g.act.jump(); jumps++; log('jump over ' + blocked.type + ' in own lane (block cleared while y > h-.1; player grounded)'); }
        else if (cand !== undefined && i >= lockUntil) { if (cand < S.lane) g.act.left(); else g.act.right(); lockUntil = i + 3; log('lane ' + cand + (mine > changeRoom ? '' : ' (no room to clear own lane first)')); }
        else if (cand !== undefined) { if (cand < S.lane) g.act.left(); else g.act.right(); log('lane ' + cand + ' (locked, repeated)'); }
        else { // every lane blocked to the horizon: the game has no brake action, so take the largest clearance and say so
          braked++; const best = [-1, 0, 1].sort((a, b) => clear[b] - clear[a])[0];
          if (best !== S.lane && i >= lockUntil) { if (best < S.lane) g.act.left(); else g.act.right(); lockUntil = i + 3; }
          else if (mine < Math.max(7, S.speed * .32)) g.act.jump();
          log('brake: unavailable (no brake input), largest clearance lane ' + best);
        }
      }
      g.upd(1 / 30); frames++;
    }
    let cause = null, inst = null; if (S.over) { const all = g.entities().filter(e => !['coin', 'pu'].includes(e.type)); const nr = all.sort((a, b) => Math.abs(a.s - S.s) - Math.abs(b.s - S.s))[0]; cause = nr ? `${nr.type}@lane${nr.lane} d=${(nr.s - S.s).toFixed(1)}m speed=${S.speed.toFixed(1)} y=${S.y.toFixed(2)} slide=${S.slide > 0} visible=${nr.m ? nr.m.visible : null}` : 'none';
      if (nr) { const grp = all.filter(e => Math.abs(e.s - nr.s) < 3); const bl = new Set(); for (const e of grp) { if (e.type === 'block' || e.type === 'wall') bl.add(e.lane); if (e.type === 'mover') { bl.add(-1); bl.add(0); } }
        inst = { group: grp.map(e => e.type + '@' + e.lane).join(','), freeLanesAtObstacle: [-1, 0, 1].filter(l => !bl.has(l)), warningDistanceM: +(1.937 * S.speed).toFixed(1), killerVisible: nr.m ? nr.m.visible : null, lastDecisions: dec.slice(-3) }; } }
    out.push({ seed: SB + r, died: S.over, cause, inst, dist: Math.round(S.s - s0), secs: +(frames / 30).toFixed(0), coins: S.coins, brakeFrames: braked, jumpFrames: jumps }); tot += frames / 30; }
  return { out, tot }; }, [L, RUNS, SECS, SB, LV]);
const naive = await p.evaluate(([L, SB, LV]) => { const g = __g, S = g.S; const out = [];
  for (let r = 0; r < 8; r++) { g.startRun(SB + r, LV[L - 1] + (L > 1 ? 5 : 0)); const s0 = S.s; let i = 0; for (; i < 90 * 30 && !S.over; i++) g.upd(1 / 30);
    const near = g.entities().filter(e => !['coin', 'pu'].includes(e.type)).map(e => Math.abs(e.s - S.s)).sort((a, b) => a - b)[0];
    out.push({ died: S.over, dist: Math.round(S.s - s0), nearestObstacleM: near === undefined ? null : +near.toFixed(1) }); }
  return out; }, [L, SB, LV]);
const R = []; const T = (n, thr, worst, ok, note) => R.push(row('gameplayTestsV5', n, thr, worst, ok, note));
const died = safe.out.filter(x => x.died);
const hidden = died.filter(x => x.inst && x.inst.killerVisible === false);
T(`L${L}_safeBot_never_dies`, '0 deaths', `${died.length} of ${RUNS} runs died (${safe.tot.toFixed(0)} s played, deaths: ${died.map(x => x.seed + ' at ' + x.dist + 'm ' + x.cause).join('; ') || 'none'})`, died.length === 0, 'bot v5: horizon 1.937 s x speed, lane change only when it can finish before the obstacle in the lane being left, jump over a block only when grounded; spec: 100 runs x 300 s per level');
T(`L${L}_no_death_on_invisible_obstacle`, '0 deaths on an obstacle the player could not see', `${hidden.length} of ${died.length} deaths had the killer mesh hidden`, hidden.length === 0, 'game fix a094e1c keeps lethal obstacles visible until passed; any hidden killer here is a real game FAIL');
T(`L${L}_runs_executed`, 'spec: 100 runs x 300 s', `${RUNS} runs x ${SECS} s (part ${PART})`, false, 'per part; the merged file holds the total');
const nd = naive.filter(x => x.died), atObs = nd.filter(x => x.nearestObstacleM !== null && x.nearestObstacleM <= 3);
T(`L${L}_naiveBot_must_die`, 'all 8 runs die within 90 s', `${nd.length} of 8 died (dist ${naive.map(x => x.dist).join(',')})`, nd.length === 8);
T(`L${L}_naiveBot_dies_at_obstacle`, 'death within 3 m of an obstacle', `${atObs.length} of ${nd.length}`, nd.length > 0 && atObs.length === nd.length);
console.log(R.map(r => `${r.status.padEnd(8)} ${r.name} | ${r.worst.slice(0, 220)}`).join('\n'));
fs.mkdirSync('reports/results', { recursive: true });
const commit = (() => { try { return execSync('git rev-parse --short HEAD').toString().trim(); } catch (e) { return 'unknown'; } })();
fs.writeFileSync(`reports/results/gameplayV5_L${L}_p${PART}.json`, JSON.stringify({ name: 'gameplayTestsV5', date: new Date().toISOString(), meta: { commit, ms: Date.now() - t0, safe: safe.out, naive, bot: 'v5' }, rows: R }, null, 1));
await b.close();
