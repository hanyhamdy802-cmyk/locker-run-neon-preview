// Safe-route proof per obstacle group: at least one lane must be passable by lane change, jump or slide, and the moving barrier keeps lane +1 free.
/* The jump limit lives here and only here: the generator imports it (main.js, OB.make) so a block can never be built taller than the
   player can clear. A slide obstacle (the overhead gate sign, userData.high) is exempt: the player goes under it, never over it. */
export const JUMP_CLEAR = 1.7;
/* A coin may never sit inside an obstacle volume. One predicate, used by the guard below and by the generator's placement pass, so
   the two can never disagree about what "inside" means. Returns the obstacle type it hits, or null. */
export function coinHitsObstacle(c, o) {
  if (Math.abs(o.s - c.s) >= (o.d || 0) / 2 + .35) return null;
  const same = o.type === 'bar' || (o.type === 'wall' && o.lane === c.lane) || (o.type === 'block' && o.lane === c.lane) || (o.type === 'mover' && c.lane !== 1);
  const top = o.h ? o.h + .1 : (o.type === 'bar' ? 1.2 : 0);
  if (same && c.y < top + .4 && !(o.type === 'bar' && c.y < 1.1)) return o.type;
  return null;
}
export function validateObstacles(ents, C, speedAt, reactAt) {
  const bad = []; const groups = new Map(); let count = 0;
  for (const e of ents) { if (e.type === 'coin' || e.type === 'pu') continue; count++; const k = Math.round(e.s); (groups.get(k) || groups.set(k, []).get(k)).push(e); }
  for (const [s, g] of groups) {
    const walls = g.filter(e => e.type === 'wall').map(e => e.lane);
    if (walls.length >= 3) bad.push({ s, why: 'all lanes walled' });
    if (g.some(e => e.type === 'mover') && g.some(e => e.type === 'wall' && e.lane === 1)) bad.push({ s, why: 'mover lane blocked' });
    if (g.some(e => e.type === 'block' && e.h > JUMP_CLEAR && !e.slide)) bad.push({ s, why: 'block not jumpable' });
  }
  // reaction time: consecutive groups must be spaced >= reaction * speed
  const ss = [...groups.keys()].sort((a, b) => a - b);
  for (let i = 1; i < ss.length; i++) { const v = speedAt(ss[i]); const lvl = reactAt ? reactAt(ss[i]) : (ss[i] < 12000 ? .55 : .35); const need = Math.max(lvl * v, 8); if (ss[i] - ss[i - 1] < need) bad.push({ s: ss[i], why: 'spacing ' + (ss[i] - ss[i - 1]) + ' < ' + need.toFixed(1) }); }
  // coins (section 7.3): on the surface (|lane|<=1), never inside an obstacle volume, no overlapping/crossing coins
  const coins = ents.filter(e => e.type === 'coin'); let cbad = 0; const cfirst = [];
  const obs = ents.filter(e => e.type !== 'coin' && e.type !== 'pu');
  const mark = (e, why) => { cbad++; if (cfirst.length < 5) cfirst.push({ s: Math.round(e.s), lane: e.lane, why }); };
  for (const c of coins) { if (Math.abs(c.lane) > 1) mark(c, 'off surface');
    for (const o of obs) { const why = coinHitsObstacle(c, o); if (why) { mark(c, 'inside ' + why); break; } } }
  const sorted = coins.slice().sort((a, b) => a.s - b.s);
  for (let i = 0; i < sorted.length; i++) for (let j = i + 1; j < sorted.length && sorted[j].s - sorted[i].s < 1.2; j++) { const a = sorted[i], b = sorted[j]; if (Math.hypot(a.s - b.s, (a.lane - b.lane) * 2.4) < 1.0) mark(a, 'overlapping coins'); }
  return { coins: coins.length, coinViolations: cbad, coinFirst: cfirst, obstacleGroups: groups.size, obstacles: count, violations: bad.length, first: bad.slice(0, 5) };
}
