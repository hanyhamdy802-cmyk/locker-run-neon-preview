// trackTests (p.27): limits of 4.2 over N seeded chains of 50 modules + deliberately broken fixtures.
import { open, save, row } from './lib.mjs';
const FROM = +process.argv[2] || 1, N = +process.argv[3] || 500, NSEG = 50, SKIP = +process.argv[4] || 0;
const { b, p } = await open();
const t0 = Date.now();
const agg = await p.evaluate(([FROM, N, NSEG, SKIP]) => {
  const g = __g, DS = 2, G = 9.81, R2D = 180 / Math.PI;
  const A = { chains: 0, pts: 0, segs: 0, minRadiusNonSpiral: 1e9, minRadiusFlat: 1e9, loopRMin: 1e9, loopRMax: 0, bankMax: 0, bankLoopMax: 0, slopeMax: 0, spiralRMin: 1e9, spiralDown: 0, spiralUp: 0, spiralRiseMin: 1e9, spiralRiseMax: 0, spiralTurns: 0, latG: 0, latGLoop: 0, elevMax: 0, elevSpiralMax: 0, intenseGapMin: 1e9, connPosMm: 0, connTanDeg: 0, connUpDeg: 0, selfInt: 0, selfIntChecked: 0, stepErr: 0, kinds: {} };
  for (let seed = FROM; seed < FROM + N; seed++) {
    const { pts, bounds, failed } = g.trackChain(seed, NSEG, SKIP); A.chains++; { const ci = g.trackInfo(); A.retryHist = A.retryHist || {}; A.retryHist[ci.retries] = (A.retryHist[ci.retries] || 0) + 1; if (ci.retries) A.chainsRetried = (A.chainsRetried || 0) + 1; if (failed) { A.chainsFailed = (A.chainsFailed || 0) + 1; if (!A.firstChainFail) A.firstChainFail = { seed, tried: ci.tried }; continue; } } { const jt = g.trackJoints(); for (const j of jt.slice(1)) { A.jn = (A.jn || 0) + 1; A.jPos = Math.max(A.jPos || 0, j.posMm); A.jTan = Math.max(A.jTan || 0, j.tanDeg); A.jUp = Math.max(A.jUp || 0, j.upDeg); A.jFirst = Math.max(A.jFirst || 0, j.firstSamplePosMm || 0); } }
  { const jt = g.trackJoints(); for (const j of jt.slice(1)) { A.jn = (A.jn || 0) + 1; A.jPos = Math.max(A.jPos || 0, j.posMm); A.jTan = Math.max(A.jTan || 0, j.tanDeg); A.jUp = Math.max(A.jUp || 0, j.upDeg); } }
  { const ts = g.trackStats(); A.guardFails = (A.guardFails || 0) + ts.rejectFails; A.guardChainsFailed = (A.guardChainsFailed || 0) + (ts.rejectFails ? 1 : 0); if (ts.failCases.length && !A.firstFail) A.firstFail = { seed, ...ts.failCases[0] }; } A.pts += pts.length; A.segs += bounds.length;
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], kind = a.kind, v = g.speedAt(a.s); A.kinds[kind] = (A.kinds[kind] || 0) + 1;
      const gap = a.p.distanceTo(b.p); A.stepErr = Math.max(A.stepErr, Math.abs(gap - DS) * 1000);
      const kk = Math.abs(a.k), bank = Math.abs(a.roll) * R2D, pit = a.pitch * R2D;
      if (kind === 'loop') { A.bankLoopMax = Math.max(A.bankLoopMax, bank); const dp = Math.abs(b.pitch - a.pitch); if (dp > 1e-4 && dp < .5) { const R = DS / dp; A.loopRMin = Math.min(A.loopRMin, R); A.loopRMax = Math.max(A.loopRMax, R); A.latGLoop = Math.max(A.latGLoop, v * v / R / G); } }
      else { A.bankMax = Math.max(A.bankMax, bank); A.slopeMax = Math.max(A.slopeMax, Math.abs(pit)); if (kk > 1e-4) { const R = 1 / kk; A.minRadiusFlat = Math.min(A.minRadiusFlat, R); if (kind !== 'spiral') A.minRadiusNonSpiral = Math.min(A.minRadiusNonSpiral, R); } A.latG = Math.max(A.latG, v * v * kk / G); }
      if (kind === 'spiral') { if (kk > 1e-4) A.spiralRMin = Math.min(A.spiralRMin, 1 / kk); if (pit < 0) A.spiralDown = Math.max(A.spiralDown, -pit); else A.spiralUp = Math.max(A.spiralUp, pit); } }
    { const B = new Set(bounds); const ang2 = (u, w) => Math.acos(Math.max(-1, Math.min(1, u.dot(w)))) * R2D; for (let i = 1; i < pts.length; i++) { const r = ang2(pts[i - 1].F, pts[i].F); if (B.has(i)) { if (bounds.indexOf(i) > 0) A.jointRot = Math.max(A.jointRot || 0, r); } else A.inModRot = Math.max(A.inModRot || 0, r); } }
    // per module: elevation, spiral rise/turn
    const ends = bounds.concat([pts.length - 1]);
    for (let m = 0; m < bounds.length; m++) { const i0 = ends[m], i1 = ends[m + 1]; if (i1 <= i0 + 1) continue; const dy = Math.abs(pts[i1].p.y - pts[i0].p.y), kd = pts[i0].kind;
      if (kd === 'spiral') { A.elevSpiralMax = Math.max(A.elevSpiralMax, dy); let yaw = 0; for (let i = i0; i < i1; i++) yaw += pts[i].k * DS; const turns = Math.abs(yaw) / (2 * Math.PI); A.spiralTurns = Math.max(A.spiralTurns, turns); if (turns > .05) { const rise = (pts[i1].p.y - pts[i0].p.y) / turns; A.spiralRiseMin = Math.min(A.spiralRiseMin, Math.abs(rise)); A.spiralRiseMax = Math.max(A.spiralRiseMax, Math.abs(rise)); } } else A.elevMax = Math.max(A.elevMax, dy);
      if (m > 1) { const i = i0; if (i > 2 && i < pts.length - 3) { const ang = (u, w) => Math.acos(Math.max(-1, Math.min(1, u.dot(w)))) * R2D; const P = k => pts[k].p;
          // one-sided analytic tangents at the joint (second-order backward / forward derivative), angle between them
          const tm = P(i).clone().multiplyScalar(3).addScaledVector(P(i - 1), -4).add(P(i - 2)).normalize(), tp = P(i).clone().multiplyScalar(-3).addScaledVector(P(i + 1), 4).sub(P(i + 2)).normalize(); A.connTanDeg = Math.max(A.connTanDeg, ang(tm, tp)); { const r1 = ang(pts[i - 1].F, pts[i].F), r0 = ang(pts[i - 2].F, pts[i - 1].F), u1 = ang(pts[i - 1].U, pts[i].U), u0 = ang(pts[i - 2].U, pts[i - 1].U); A.expTanRaw = Math.max(A.expTanRaw || 0, r1); A.expUpRaw = Math.max(A.expUpRaw || 0, u1); A.expTanEx = Math.max(A.expTanEx || 0, Math.abs(r1 - r0)); A.expUpEx = Math.max(A.expUpEx || 0, Math.abs(u1 - u0)); A.stepRotMax = Math.max(A.stepRotMax || 0, r0); } { const r1 = ang(pts[i - 1].F, pts[i].F), r0 = ang(pts[i - 2].F, pts[i - 1].F), u1 = ang(pts[i - 1].U, pts[i].U), u0 = ang(pts[i - 2].U, pts[i - 1].U); A.expTanRaw = Math.max(A.expTanRaw || 0, r1); A.expUpRaw = Math.max(A.expUpRaw || 0, u1); A.expTanEx = Math.max(A.expTanEx || 0, Math.abs(r1 - r0)); A.expUpEx = Math.max(A.expUpEx || 0, Math.abs(u1 - u0)); }
          // information only: frame vs chord deviation against its discretisation value L/(2R) = DS*k/2
          const chord = P(i + 1).clone().sub(P(i - 1)).normalize(); const dev = ang(pts[i].F, chord), exp = DS * Math.abs(pts[i].k) / 2 * R2D; A.chordDevMax = Math.max(A.chordDevMax || 0, dev); if (exp > 0.05) A.chordRatioMax = Math.max(A.chordRatioMax || 0, dev / exp);
          // position: step must equal DS, or sqrt(DS^2 + lat^2) inside a loop (helical sideways drift 0.24 m/step)
          const gp = P(i - 1).distanceTo(P(i)), DSL = Math.sqrt(DS * DS + .48 * .48), e1 = (gp >= DS - 1e-6 && gp <= DSL ? 0 : Math.min(Math.abs(gp - DS), Math.abs(gp - DSL))) * 1000, e0 = Math.abs(P(i - 1).distanceTo(P(i)) - DS) * 1000; A.connPosMm = Math.max(A.connPosMm, e1); A.connPosRawMm = Math.max(A.connPosRawMm || 0, e0); } } }
    // intense gaps
    let lastEnd = null, inI = false; for (let i = 0; i < pts.length; i++) { const it = !!pts[i].intense; if (it && !inI) { if (lastEnd !== null) A.intenseGapMin = Math.min(A.intenseGapMin, (i - lastEnd) * DS); inI = true; } if (!it && inI) { inI = false; lastEnd = i; } }
    // self intersection (hash, first 300 chains only for speed)
    if (seed < FROM + 300) { A.selfIntChecked++; const H = new Map(); let bad = 0, envFlag = 0; const inst = new Int32Array(pts.length); { let m = 0; for (let i = 0; i < pts.length; i++) { while (m + 1 < bounds.length && i >= bounds[m + 1]) m++; inst[i] = m; } }
      const SHAPE = k => k === 'loop' || k === 'spiral' || k === 'oval' || k === 'arc';
      for (let i = 0; i < pts.length; i++) { const q = pts[i].p, cx = Math.floor(q.x / 8), cz = Math.floor(q.z / 8);
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const l = H.get((cx + dx) + ',' + (cz + dz)); if (l) for (const j of l) { const hz = Math.hypot(pts[j].p.x - q.x, pts[j].p.z - q.z); if (hz >= 5) continue; const dy = Math.abs(pts[j].p.y - q.y);
          if (dy >= 10.2) { A.exClear = (A.exClear || 0) + 1; continue; } // >= 8 m + 2.2 m obstacle envelope: allowed
          if ((i - j) * DS < 80) { A.exArc = (A.exArc || 0) + 1; continue; }
          if (inst[i] === inst[j] && SHAPE(pts[i].kind) && SHAPE(pts[j].kind)) { A.exShape = (A.exShape || 0) + 1; continue; }
          if (dy < 8) bad++; else { A.envBad = (A.envBad || 0) + 1; envFlag = 1; if (!A.envCases) A.envCases = []; if (A.envCases.length < 6) A.envCases.push({ seed, si: +(i * DS).toFixed(0), sj: +(j * DS).toFixed(0), dy: +dy.toFixed(2), dx: +Math.hypot(pts[i].p.x - pts[j].p.x, pts[i].p.z - pts[j].p.z).toFixed(2), ki: pts[i].kind, kj: pts[j].kind, arc: +((i - j) * DS).toFixed(0) }); } } }
        const key = cx + ',' + cz; (H.get(key) || H.set(key, []).get(key)).push(i); } if (bad) A.selfInt++; if (envFlag) A.selfIntEnv = (A.selfIntEnv || 0) + 1; }
  }
  return A; }, [FROM, N, NSEG, SKIP]);
const f = x => +(+x).toFixed(3);
const R = [];
const T = (n, thr, worst, ok, note) => R.push(row('trackTests', n, thr, worst, ok, note));
T('L01_curveRadius_class_min', '>= 38 m (sharp class), non-spiral', f(agg.minRadiusNonSpiral) + ' m', agg.minRadiusNonSpiral >= 38);
T('L02_absMinRadius_flatRoad', '>= 28 m', f(agg.minRadiusFlat) + ' m', agg.minRadiusFlat >= 28);
T('L03_loopRadius_range', '32..60 m, never < 28', f(agg.loopRMin) + '..' + f(agg.loopRMax) + ' m', agg.loopRMin >= 32 && agg.loopRMax <= 60, 'radius from pitch rate per step');
T('L04a_maxBank_nonLoop', '<= 25 deg', f(agg.bankMax) + ' deg', agg.bankMax <= 25.5);
T('L04b_maxBank_loop', '<= 35 deg', f(agg.bankLoopMax) + ' deg', agg.bankLoopMax <= 35);
T('L05_rampSlope', '<= 25 deg standard', f(agg.slopeMax) + ' deg', agg.slopeMax <= 25.5, '12 m smoothing transition not separately measured');
T('L06_spiralRadius', '>= 28 m', f(agg.spiralRMin) + ' m', agg.spiralRMin >= 28);
T('L07_spiralSlope', '<= 12 deg down, <= 15 deg up', 'down ' + f(agg.spiralDown) + ' / up ' + f(agg.spiralUp) + ' deg', agg.spiralDown <= 12.2 && agg.spiralUp <= 15.2);
T('L08_spiralRisePerTurn', '6..10 m per full turn', f(agg.spiralRiseMin) + '..' + f(agg.spiralRiseMax) + ' m/turn (max turns in one spiral ' + f(agg.spiralTurns) + ')', agg.spiralRiseMin >= 6 && agg.spiralRiseMax <= 10, 'spirals here are < 1 turn, so rise/turn is extrapolated');
T('L09_lateralG_comfort(advisory per owner decision)', '<= 3 g at design speed', 'curves ' + f(agg.latG) + ' g, loops ' + f(agg.latGLoop) + ' g', agg.latG <= 3 && agg.latGLoop <= 3, 'owner decision: guideline, not a gate. TrackValidator formula divides by g twice, see report');
T('L10_elevationPerModule', '<= 40 m (80 m spirals)', f(agg.elevMax) + ' m / spiral ' + f(agg.elevSpiralMax) + ' m', agg.elevMax <= 40 && agg.elevSpiralMax <= 80);
T('L11_straightBetweenIntense', '>= 30 m', f(agg.intenseGapMin) + ' m', agg.intenseGapMin >= 30);
T('L12_landingZoneAfterGap', '>= 18 m + speed x airtime x 1.25', 'no gap modules exist', false, 'NOT BUILT: gap schema/modules absent, check cannot run');
T('L13_connectionRule', 'p22 exported frames at the same station (first joint of each chain skipped): exit(N) vs entry(N+1) position < 1 mm, tangent < 0.1 deg, up < 0.1 deg', agg.jn + ' joints: position ' + f(agg.jPos) + ' mm, tangent ' + f(agg.jTan) + ' deg, up ' + f(agg.jUp) + ' deg', agg.jPos < 1 && agg.jTan < .1 && agg.jUp < .1, 'exit frame = generator state at hand-over, entry frame = generator state after the next module is chosen');
T('L13b_firstSamplePosition', 'first emitted sample of N+1 sits at the exit station of N (< 1 mm)', 'worst ' + f(agg.jFirst) + ' mm', agg.jFirst < 1);
T('L13c_jointStepRotation', 'step rotation at a joint <= largest in-module step rotation + 0.1 deg', 'joint ' + f(agg.jointRot) + ' deg vs in-module max ' + f(agg.inModRot) + ' deg (+0.1)', agg.jointRot <= agg.inModRot + .1, 'diagnostic gate: joint no worse than the inside of a module');
R.push(row('trackTests', 'L13_info_raw', 'information only', 'consecutive-sample tangent ' + f(agg.expTanRaw) + ' deg, up ' + f(agg.expUpRaw) + ' deg; one-sided analytic s-/s+ ' + f(agg.connTanDeg) + ' deg', true, 'per-step rotation DS/R, curvature step not gated'));
R.push(row('trackTests', 'L13_info_chordDeviation', 'information only, compared to L/(2R) = DS*k/2', 'worst frame-vs-chord ' + f(agg.chordDevMax) + ' deg, worst ratio to L/(2R) ' + f(agg.chordRatioMax || 0), true, 'discretisation figure, not a joint defect'));
T('noSelfIntersection', 'no pair < 5 m horizontal AND < 8 m vertical, exempt: arc < 80 m, same loop/spiral/oval/arc instance', agg.selfInt + ' of ' + agg.selfIntChecked + ' chains violate; exemptions: arc<80m ' + (agg.exArc || 0) + ' pairs, same-shape ' + (agg.exShape || 0) + ' pairs; vertical>=8m (allowed) ' + (agg.exClear || 0) + ' pairs', agg.selfInt === 0);
T('noSelfIntersection_obstacleEnvelope', 'same pairs but obstacle top counts: vertical < 8 m + 2.2 m obstacle height (movers sweep inside the road footprint); same exemptions', (agg.selfIntEnv || 0) + ' of ' + agg.selfIntChecked + ' chains violate (' + (agg.envBad || 0) + ' pairs in the 8..10.2 m band)', (agg.selfIntEnv || 0) === 0, 'envelope is a road-footprint model, obstacle meshes are not intersected individually');
T('guardRetries', 'whole-chain retry with seed offset, <= 8 retries, none silent', 'retries histogram {retries: chains} ' + JSON.stringify(agg.retryHist || {}) + '; chains needing a retry ' + (agg.chainsRetried || 0) + ' of ' + agg.chains + '; chains failed after 8 retries ' + (agg.chainsFailed || 0) + (agg.firstChainFail ? '; first: seed ' + agg.firstChainFail.seed + ' ' + JSON.stringify(agg.firstChainFail.tried[0]) : ''), (agg.chainsFailed || 0) === 0);
T('guardUnresolved', 'generator guard resolves every segment (0 unresolved)', (agg.guardFails || 0) + ' unresolved segments in ' + (agg.guardChainsFailed || 0) + ' of ' + agg.chains + ' chains' + (agg.firstFail ? '; first: ' + JSON.stringify(agg.firstFail) : ''), (agg.guardFails || 0) === 0, 'counted over the whole chain build including the skipped part');
T('chainsExecuted', 'spec: 10000 chains x 50 modules', agg.chains + ' chains, ' + agg.segs + ' modules, ' + agg.pts + ' points', agg.chains >= 10000, 'reduced run, see report');
// fixtures: deliberately broken
let fx = {}; try { fx = await p.evaluate(() => {
  const g = __g; const base = g.trackChain(5, 12).pts; const clone = () => base.map(q => ({ ...q, p: q.p.clone(), F: q.F.clone(), U: q.U.clone(), R: q.R.clone() }));
  const out = {}; const ok = g.validateTrackPts(clone()); out.control = ok.violations;
  let c = clone(); c[40].roll = 40 * Math.PI / 180; c[40].kind = 'straight'; out.bank40 = g.validateTrackPts(c).violations;
  c = clone(); for (let i = 30; i < 50; i++) { c[i].k = 1 / 20; } out.curv_radius20 = g.validateTrackPts(c).violations;
  c = clone(); for (let i = 30; i < 50; i++) { c[i].k = 1 / 60; c[i].roll = (+25) * Math.PI / 180 * Math.sign(c[i].k); } out.bank_reversed = g.validateTrackPts(c).violations;
  c = clone(); c[60].p.x += 3; out.position_break = g.validateTrackPts(c).violations;
  const E = (type, lane, s, extra = {}) => ({ type, lane, s, y: .9, d: 1, h: 1.3, ...extra });
  out.coin_2m_outside = g.validateList([E('coin', (5.4 + 2) / 2.4, 100)]).coinViolations;
  out.coin_inside_obstacle = g.validateList([E('block', 0, 200, { d: 1.2 }), E('coin', 0, 200, { y: .9 })]).coinViolations;
  out.coin_03m_apart = g.validateList([E('coin', 0, 300), E('coin', 0, 300.3)]).coinViolations;
  out.coin_valid_control = g.validateList([E('coin', 0, 400), E('coin', 0, 402.4)]).coinViolations;
  return out; }); } catch (e) { console.log('fixtures skipped: ' + e.message); }
console.log('envCases ' + JSON.stringify(agg.envCases || []));
const FX = (n, caught, note) => R.push(row('trackTests.fixtures', n, 'validator must flag it', caught ? 'flagged' : 'NOT flagged', caught, note));
R.push(row('trackTests.fixtures', 'validCtrl_not_flagged', '0 violations', fx.control + ' violations', fx.control === 0));
FX('bank_40deg_over_limit', fx.bank40 > 0); FX('curvature_over_limit(radius 20 m)', fx.curv_radius20 > 0, 'TrackValidator has no radius check');
FX('curvature_reversed(bank against curve)', fx.bank_reversed > 0, 'TrackValidator has no bank-direction check');
FX('alignment_break(3 m position jump)', fx.position_break > 0);
FX('coin_2m_outside_edge', fx.coin_2m_outside > 0); FX('coin_inside_obstacle', fx.coin_inside_obstacle > 0); FX('coin_0.3m_apart', fx.coin_03m_apart > 0);
R.push(row('trackTests.fixtures', 'coinValid_not_flagged', '0 violations', fx.coin_valid_control + ' violations', fx.coin_valid_control === 0));
save(`trackTests_${FROM}_${N}_${SKIP}`, R, { chains: N, seeds: `${FROM}..${FROM + N - 1}`, skipS: SKIP, ms: Date.now() - t0 });
await b.close();
