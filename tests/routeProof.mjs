// routeProof (p.10): constructive proof that a safe route exists. Forward search over lane / jump / slide inputs using the game's own player + collision rules
// (dt 1/30, exp lane relaxation tau .045, jump vy 10.6, g 28, slide .7 s, cooldown .8 s, hit box |ds| < d/2+.35 and |dx| < wid+.3). Maximises the minimum margin (m) so the witness is the safest route.
// args: level runs horizonM seedBase
import { open, save, row } from './lib.mjs';
const L = +process.argv[2] || 1, RUNS = +process.argv[3] || 6, HOR = +process.argv[4] || 300, SB = +process.argv[5] || 100;
const LV = [0, 1000, 2500, 5000, 8000, 12000];
const { b, p } = await open(); const t0 = Date.now();
const res = await p.evaluate(([L, RUNS, HOR, SB, LV]) => { const g = __g, out = [];
  for (let r = 0; r < RUNS; r++) { const seed = SB + r; g.startRun(seed, LV[L - 1] + (L > 1 ? 5 : 0)); const S = g.S, s0 = S.s; g.ensure(s0 + HOR + 40);
    const ob = g.entities().filter(e => !['coin', 'pu'].includes(e.type) && e.s >= s0 - 5 && e.s < s0 + HOR + 20).map(e => ({ type: e.type, s: e.s, lane: e.lane, h: e.h || 0, d: e.d, ph: e.ph || 0, period: e.period || 2.4 })).sort((a, b) => a.s - b.s);
    const DT = 1 / 30, LANE = 2.4; const traj = []; let s = s0, t = 0, mul = S.mul || 1; // speed model: base speed, mul = 1
    while (s < s0 + HOR) { t += DT; s += g.speedAt(s) * DT; traj.push({ s, t, v: g.speedAt(s) }); }
    const margin = (st, f) => { const { s, t } = traj[f]; let m = 99, hit = false, who = null;
      for (const o of ob) { const ds = Math.abs(o.s - s), lim = o.d / 2 + .35; if (ds > lim + 6) { if (o.s > s + 6) break; continue; }
        const ex = o.type === 'mover' ? Math.sin(t * Math.PI * 2 / o.period + o.ph) * LANE * .5 - LANE * .5 : o.lane * LANE, wid = o.type === 'bar' ? 99 : LANE * .43 + .3, dx = Math.abs(ex - st.x);
        let mg; if (ds < lim && dx < wid) { if (o.type === 'block' && st.y > o.h - .1) mg = st.y - (o.h - .1); else if (o.type === 'bar' && st.slide > 0) mg = st.slide * traj[f].v; else { hit = true; who = o; break; } } else if (ds < lim + traj[f].v * DT && dx >= wid) mg = dx - wid; else continue; // lateral clearance while the obstacle is inside the s-window (+1 frame); s-distance alone is a frame-sampling artifact
        if (mg < m) { m = mg; } }
      return { m, hit, who }; };
    let layer = [{ lane: 0, x: 0, y: 0, vy: 0, slide: 0, slideCd: 0, m: 99, par: null, act: 'start' }]; const layers = [layer]; let died = null;
    for (let f = 0; f < traj.length && layer.length; f++) { const next = new Map(); const first = f === 0; let lastWho = null;
      for (const st of layer) for (const act of ['none', 'left', 'right', 'jump', 'down']) {
        let lane = st.lane, vy = st.vy, slide = st.slide, slideCd = st.slideCd, y = st.y;
        if (act === 'left') lane = Math.max(-1, lane - 1); else if (act === 'right') lane = Math.min(1, lane + 1);
        else if (act === 'jump') { if (y <= .05) { slide = 0; vy = 10.6; } else continue; } else if (act === 'down') { if (y > .05) vy = -18; else if (slideCd <= 0) { slide = .7; slideCd = .8; } else continue; }
        if (slideCd > 0) slideCd -= DT; let x = st.x + (lane * LANE - st.x) * (1 - Math.exp(-DT / .045)); vy -= 28 * DT; y += vy * DT; if (y < 0) { y = 0; vy = 0; } if (slide > 0) slide -= DT;
        const ns = { lane, x, y, vy, slide, slideCd, m: 0, par: st, act }; const mm = margin(ns, f); if (mm.hit) { lastWho = mm.who; continue; } ns.m = Math.min(st.m, mm.m);
        const key = lane + '|' + Math.round(x / .15) + '|' + Math.round(y / .15) + '|' + Math.round(vy) + '|' + (slide > 0 ? Math.ceil(slide / .1) : 0) + '|' + Math.ceil(Math.max(0, slideCd) / .2); const o = next.get(key); if (!o || o.m < ns.m) next.set(key, ns); }
      layer = [...next.values()].sort((a, b) => b.m - a.m).slice(0, 1500); layers.push(layer);
      if (!layer.length) { died = { frame: f, s: Math.round(traj[f].s), closedBy: lastWho && { type: lastWho.type, lane: lastWho.lane, s: Math.round(lastWho.s) } }; } }
    if (died) { out.push({ seed, route: false, ...died }); continue; }
    const best = layer.reduce((a, b) => b.m > a.m ? b : a); const seq = []; let n = best, f = traj.length; while (n && n.par) { f--; if (n.act !== 'none') seq.push({ s: Math.round(traj[f].s - s0), t: +traj[f].t.toFixed(2), act: n.act, lane: n.lane }); n = n.par; } seq.reverse();
    // hardest groups: obstacle passes with the smallest margin along the witness
    out.push({ seed, route: true, minMarginM: +best.m.toFixed(2), obstacles: ob.length, inputs: seq.length, witness: seq.slice(0, 40) }); }
  return out; }, [L, RUNS, HOR, SB, LV]);
const R = []; const bad = res.filter(x => !x.route);
R.push(row('routeProof', `L${L}_safeRouteExists`, 'every seed: a collision-free route over the horizon exists', `${res.length - bad.length}/${res.length} seeds have a route; closed: ${bad.map(x => x.seed + '@' + x.s + 'm by ' + JSON.stringify(x.closedBy)).join('; ') || 'none'}; min margin ${Math.min(...res.filter(x => x.route).map(x => x.minMarginM)).toFixed(2)} m`, bad.length === 0, `horizon ${HOR} m from level start, jumpBuf input not modelled`));
save(`routeProof_L${L}`, R, { witnesses: res, ms: Date.now() - t0 }); console.log(JSON.stringify(res.map(x => ({ seed: x.seed, route: x.route, m: x.minMarginM, inputs: x.inputs, closed: x.closedBy })))); await b.close();
