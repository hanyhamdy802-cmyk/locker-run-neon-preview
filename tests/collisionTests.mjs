// collisionTests (p.27): hitbox vs mesh bounds, phantom collisions, coin containment, landing on every module type.
import { open, save, row } from './lib.mjs';
const { b, p } = await open();
const R = []; const T = (n, thr, worst, ok, note) => R.push(row('collisionTests', n, thr, worst, ok, note));
// 1. hitbox vs visual mesh
const hb = await p.evaluate(() => { const g = __g; g.startRun(7, 0); const seen = new Set(); let n = 0, dd = 0, dh = 0, latMargin = -9;
  for (let s = 0; s < 9000; s += 150) { g.advance(s); for (const e of g.entities()) { if (!['block', 'wall', 'mover'].includes(e.type) || seen.has(e)) continue; seen.add(e); n++; dd = Math.max(dd, Math.abs(e.m.scale.z - e.d)); dh = Math.max(dh, Math.abs(e.m.scale.y - e.h)); latMargin = Math.max(latMargin, 2.4 * .43 - e.m.scale.x / 2); } }
  return { n, dd, dh, latMargin }; });
T('hitbox_depth_matches_mesh', '<= 0.01 m', hb.dd.toFixed(3) + ' m over ' + hb.n + ' obstacles', hb.dd <= .01);
T('hitbox_height_matches_mesh', '<= 0.01 m', hb.dh.toFixed(3) + ' m', hb.dh <= .01);
T('hitbox_halfwidth_vs_mesh', 'hit half-width <= mesh half-width (+0.3 m player half-width)', 'hit ' + (2.4 * .43).toFixed(3) + ' m vs mesh ' + (hb.latMargin * -1 + 2.4 * .43).toFixed(3) + ' m (+0.3 player)', hb.latMargin <= 0.0001, 'hit half-width 1.032 equals mesh half-width; lateral test adds the 0.3 m player half-width, so effective margin is 0.3 m');
// 2. behavioural: true positives and phantom collisions
const beh = await p.evaluate(() => { const g = __g, S = g.S; const res = {};
  const find = (type) => { for (const atS of [0, 1005, 2505]) for (let seed = 1; seed <= 40; seed++) { g.startRun(seed, atS); g.advance(atS + 5); const e = g.entities().filter(x => x.type === type && x.s > atS + 80 && x.s < atS + 380).sort((a, b) => a.s - b.s)[0]; if (e) return { seed, atS, idx: g.entities().indexOf(e) }; } return null; };
  const run = (type, laneOff, action) => { const f = find(type); if (!f) return 'no-entity'; const e = g.entities()[f.idx];
    for (const o of g.entities()) if (o !== e && !['coin', 'pu'].includes(o.type) && !(type === 'wall' && o.type === 'wall' && Math.round(o.s) === Math.round(e.s))) o.s = -1e4;
    S.s = e.s - 30; S.speed = 20; S.over = false; S.run = true; S.invul = 0; S.lane = type === 'mover' ? 1 : e.lane + laneOff; S.lane = Math.max(-1, Math.min(1, S.lane)); S.x = S.lane * 2.4; const tgtDist = e.s + 6;
    for (let i = 0; i < 400 && S.s < tgtDist && !S.over; i++) { const dd = e.s - S.s; if (action === 'jump' && dd < 6 && dd > 5.5) g.act.jump(); if (action === 'slide' && dd < 5 && dd > 4.4) g.act.down(); g.upd(1 / 30); S.speed = 20; }
    return S.over ? 'crashed' : 'passed'; };
  res.block_same_lane = run('block', 0, 'none'); res.block_jump = run('block', 0, 'jump'); res.block_adjacent_lane = run('block', 1, 'none');
  res.bar_no_slide = run('bar', 0, 'none'); res.bar_slide = run('bar', 0, 'slide');
  res.mover_free_lane1 = run('mover', 0, 'none');
  return res; });
const expect = { block_same_lane: 'crashed', block_jump: 'passed', block_adjacent_lane: 'passed', bar_no_slide: 'crashed', bar_slide: 'passed', mover_free_lane1: 'passed' };
for (const k in expect) T('behaviour_' + k, expect[k], beh[k], beh[k] === expect[k], k.includes('adjacent') || k.includes('free') ? 'no phantom collision check' : 'true-positive / avoidance check');
// 3. coin containment over many seeds
const cc = await p.evaluate(() => { const g = __g; let coins = 0, bad = 0, groups = 0, viol = 0; const first = []; for (let seed = 1; seed <= 20; seed++) { const col = g.collect(true); g.startRun(seed, 0); for (let s = 0; s < 9000; s += 100) g.advance(s); g.collect(false); const v = g.validateList(col); coins += v.coins; bad += v.coinViolations; groups += v.obstacleGroups; viol += v.violations; if (v.coinFirst.length && first.length < 3) first.push(v.coinFirst[0]); } return { coins, bad, groups, viol, first }; });
T('coin_containment_20seeds_9000m', '0 coins off-surface / in obstacle / overlapping', cc.bad + ' of ' + cc.coins + ' coins (' + JSON.stringify(cc.first) + ')', cc.bad === 0);
T('obstacle_groups_20seeds_9000m', '0 validator violations', cc.viol + ' of ' + cc.groups + ' groups', cc.viol === 0);
// 4. landing detection per module kind
const kinds = ['straight', 'curve', 'hill', 'esse', 'ramp', 'sweeper', 'spiral', 'loop'];
const land = await p.evaluate((kinds) => { const g = __g, S = g.S; const out = {};
  for (const kd of kinds) { let found = null; for (let seed = 1; seed < 80 && !found; seed++) { const { pts } = g.trackChain(seed, 160); for (let i = 120; i < pts.length - 30; i++) { if (pts[i].kind === kd && pts[i + 8].kind === kd && pts[i + 16].kind === kd) { found = { seed, s: pts[i].s }; break; } } }
    if (!found) { out[kd] = 'module-not-found'; continue; }
    g.startRun(found.seed, Math.max(0, found.s - 20)); for (const o of g.entities()) if (!['coin', 'pu'].includes(o.type)) o.s = -1e4; S.over = false; S.run = true; S.invul = 99; for (let i = 0; i < 20; i++) g.upd(1 / 30);
    g.act.jump(); let t = 0, air = 0, maxY = 0; for (let i = 0; i < 120; i++) { g.upd(1 / 30); t += 1 / 30; maxY = Math.max(maxY, S.y); if (S.y > .05) air = t; else if (t > .1 && S.y <= .05 && S.vy === 0) break; }
    out[kd] = { air: +air.toFixed(2), maxY: +maxY.toFixed(2), landed: S.y <= .05 && !S.over }; }
  return out; }, kinds);
for (const kd of kinds) { const l = land[kd]; if (typeof l === 'string') T('landing_' + kd, 'jump lands within 0.6..0.9 s', l, false, 'module kind never generated in 80 seeds x 160 modules'); else T('landing_' + kd, 'jump lands within 0.6..0.9 s, y returns to 0', `air ${l.air}s peak ${l.maxY}m landed=${l.landed}`, l.landed && l.air >= .6 && l.air <= .9); }
save('collisionTests', R); await b.close();
