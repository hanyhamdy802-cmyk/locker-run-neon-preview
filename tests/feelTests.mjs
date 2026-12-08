// feelTests (Sonic feel, p20/p25): FOV, camera, lane change, input latency. Numbers are measured per frame at dt 1/60, logic + camera placement, no render.
import { open, save, row } from './lib.mjs';
import fs from 'fs';
const PART = process.argv[2] || 'all';
const SEEDS_ARG = (process.argv[3] || '7,11,23,101,102,275,40267').split(',').map(Number);
const { b, p } = await open();
const res = await p.evaluate(([PART, SEEDS_ARG]) => {
  const g = __g, S = g.S, DT = 1 / 60, cam = g.camera, player = (g.playerRef ? g.playerRef() : g.player), V = g.THREE.Vector3, R = {};
  const fr = () => { S.invul = 1e9; S.over = false; g.upd(DT); };
  if (PART === 'cam' || PART === 'all') {
  g.startRun(7); S.run = false; for (let i = 0; i < 180; i++) fr(); R.fovRest = cam.fov; R.speedRest = S.speed;
  g.startRun(7); S.run = true;
  let prevF = cam.fov, maxD = 0, fovAt35 = null, firstF35 = null, prevDir = new V(), dir = new V(), maxAng = 0, minDist = 1e9, maxDist = 0, minH = 1e9, maxH = 0, n = 0, sumD = 0, sumH = 0, angWorst = null;
  cam.getWorldDirection(prevDir);
  for (let i = 0; i < 36000; i++) {
    fr(); const dF = Math.abs(cam.fov - prevF); if (i > 0 && dF > maxD) maxD = dF; prevF = cam.fov;
    if (S.speed >= 35 && firstF35 === null) firstF35 = { frame: i, s: +S.s.toFixed(0), speed: +S.speed.toFixed(2) };
    if (S.speed >= 35 && i > 1) fovAt35 = fovAt35 === null ? [cam.fov, cam.fov] : [Math.min(fovAt35[0], cam.fov), Math.max(fovAt35[1], cam.fov)];
    cam.getWorldDirection(dir); if (i > 5) { const a = Math.acos(Math.min(1, prevDir.dot(dir))) * 180 / Math.PI / DT; if (a > maxAng) { maxAng = a; angWorst = { frame: i, s: +S.s.toFixed(0) }; } } prevDir.copy(dir);
    if (i > 5) { const d = cam.position.distanceTo(player.position); minDist = Math.min(minDist, d); maxDist = Math.max(maxDist, d); sumD += d; n++; }
  }
  Object.assign(R, { fovMaxFrameDelta: maxD, fovAt35: fovAt35, firstF35, maxCamAngDegPerSec: maxAng, angWorst, camDistMin: minDist, camDistMax: maxDist, camDistMean: sumD / n, level: S.level, sEnd: S.s });
  // lane change, at min speed (start) and max speed (>=35)
  const lane = (label) => { S.lane = 0; for (let i = 0; i < 90; i++) fr(); const x0 = S.x, sp = S.speed, s0 = S.s; g.act.right(); let t = 0, tFirst = null, tDone = null; const xs = []; for (let i = 1; i <= 90; i++) { fr(); t = i * DT; xs.push(S.x - x0); if (tFirst === null && Math.abs(S.x - x0) > 1e-4) tFirst = t; if (tDone === null && Math.abs(S.x - x0 - 2.4) <= 0.05) tDone = t; } return { label, speed: +sp.toFixed(2), x0, tFirstMotion: tFirst, tWithin5cm: tDone, dispAt0p14: xs[8] ?? null, dispFinal: xs[89], dispAt0p14_9f: xs[8], fwdMetres: S.s - s0 }; };
  g.startRun(7); S.run = true; R.laneMin = lane('min speed'); g.advance(12500); for (let i = 0; i < 600; i++) fr(); R.laneMax = lane('max speed (L5/L6 >=35)');
  // input latency: synthetic keydown -> first frame whose x changed
  g.startRun(7); S.run = true; S.lane = 0; for (let i = 0; i < 60; i++) fr(); const x0 = S.x; const t0 = performance.now(); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); const handled = performance.now() - t0; const laneSet = S.lane === 1; let frames = 0; while (Math.abs(S.x - x0) < 1e-4 && frames < 30) { fr(); frames++; }
  R.latency = { keyHandlerMs: handled, laneSet, framesToFirstMotion: frames, msAt60Hz: frames * 1000 / 60 };
  // swipe: pointerdown + pointermove 60px
  S.lane = 0; for (let i = 0; i < 60; i++) fr(); const y0 = S.x; const t1 = performance.now(); window.dispatchEvent(new PointerEvent('pointerdown', { clientX: 100, clientY: 300 })); window.dispatchEvent(new PointerEvent('pointermove', { clientX: 160, clientY: 300 })); const sw = performance.now() - t1; const swLane = S.lane === 1; let f2 = 0; while (Math.abs(S.x - y0) < 1e-4 && f2 < 30) { fr(); f2++; } window.dispatchEvent(new PointerEvent('pointerup'));
  R.latencySwipe = { handlerMs: sw, laneSet: swLane, framesToFirstMotion: f2, msAt60Hz: f2 * 1000 / 60 };
  // jump buffer 120 ms: jump pressed in air within 0.12 s before landing must fire
  g.startRun(7); S.run = true; for (let i = 0; i < 30; i++) fr(); g.act.jump(); let tt = 0, pressed = false, fired = false; for (let i = 0; i < 120; i++) { fr(); tt += DT; if (!pressed && S.vy < 0 && S.y < .6 * 0 + 0.3 && S.y > 0.01) { g.act.jump(); pressed = true; } if (pressed && S.vy > 5) { fired = true; break; } }
  R.jumpBuffer = { pressed, fired };

  }
  if (PART === 'clear' || PART === 'all') {
  // F2c camera clearance vs ALL road slabs (independent brute force over pts, incl. own section), sampled every 4th frame of a 12-min run
  g.startRun(7); S.run = true; { const P = g.pts(); let inSlab = 0, checked = 0, minD = 1e9, pushFrames = 0, fadeFrames = 0, maxPush = 0, minNow = 1e9, worst = null; const l = new V();
    for (let i = 0; i < 43200; i++) { fr(); if (S.camPush > 1e-3) { pushFrames++; maxPush = Math.max(maxPush, S.camPush); } if (S.camFade > .05) fadeFrames++;
      const dd = cam.position.distanceTo(player.position); if (i > 5) minNow = Math.min(minNow, dd);
      if (i % 4 === 0) { checked++; const pi = Math.max(0, Math.min(P.length - 1, Math.floor(S.s / 2))); for (let j = 0; j < P.length; j++) { const a = P[j]; if (Math.abs(a.p.x - cam.position.x) > 12 || Math.abs(a.p.y - cam.position.y) > 12 || Math.abs(a.p.z - cam.position.z) > 12) continue; l.copy(cam.position).sub(a.p); if (Math.abs(l.dot(a.F)) < 1.5 && Math.abs(l.dot(a.R)) < 4.2 && Math.abs(l.dot(a.U)) < .25) { inSlab++; if (!worst) worst = { frame: i, s: +S.s.toFixed(0), sSlab: a.s }; break; } } } }
    R.clear = { checked, inSlab, pushFrames, maxPush, fadeFrames, minDistToPlayer: minNow, worst, frames: 43200 }; }

  }
  if (PART === 'cam' || PART === 'all') {
  // F2d forced collision: put a road slab between head and wanted camera position (a slab from another road section, s +500 m), then right behind the player (blocks even the 3.5 m minimum)
  g.startRun(7); S.run = true; for (let i = 0; i < 120; i++) fr(); { const P = g.pts(), F0 = P[Math.floor(S.s / 2)], res = {}; const fake = (frac) => { const f = g.sample(S.s); const head = f.p.clone().addScaledVector(f.R, S.x).addScaledVector(f.U, S.y + 1.2); g.upd(0); const want = cam.position.clone().add(new V(0, 0, 0)); const dirv = want.clone().sub(head); const q = head.clone().addScaledVector(dirv, frac); const pt = { p: q, F: f.F.clone(), R: f.R.clone(), U: f.U.clone(), s: S.s + 500 }; P.push(pt); g.gridAdd(q, P.length - 1); return P.length - 1; };
    const cleanup = (j) => { P.length = j; };
    S.camFade = 0; let j = fake(.6); for (let i = 0; i < 3; i++) { g.upd(0); } res.mid = { push: S.camPush, dist: cam.position.distanceTo(g.THREE ? player.position : player.position), blockedMin: S.camBlockedMin, fade: S.camFade }; cleanup(j);
    for (let i = 0; i < 20; i++) g.upd(0);
    const f2 = g.sample(S.s); const head = f2.p.clone().addScaledVector(f2.R, S.x).addScaledVector(f2.U, S.y + 1.2); const dirv = cam.position.clone().sub(head).normalize(); const q2 = head.clone().addScaledVector(dirv, 2.0); P.push({ p: q2, F: f2.F.clone(), R: f2.R.clone(), U: f2.U.clone(), s: S.s + 500 }); g.gridAdd(q2, P.length - 1); const jj = P.length - 1; for (let i = 0; i < 40; i++) g.upd(0); S.camFade = 0; g.upd(1 / 60); res.fade1 = S.camFade; for (let i = 0; i < 3; i++) g.upd(1 / 60); const f3 = g.sample(S.s), head3 = f3.p.clone().addScaledVector(f3.R, S.x).addScaledVector(f3.U, S.y + 1.2); res.min = { push: S.camPush, headDist: cam.position.distanceTo(head3), blockedMin: S.camBlockedMin, fade: S.camFade }; cleanup(jj); R.forced = res; }
  // F6b gate unit check: raise a crest of the road between the camera and an obstacle -> sightOK must turn false; flat -> true
  g.startRun(7); S.run = true; for (let i = 0; i < 600; i++) fr(); { const e = g.entities().find(e => ['block', 'wall'].includes(e.type) && e.s > S.s + 150 && e.s > 200); const P = g.pts(); const before = g.sightOK(e); const j0 = Math.floor((e.s - 12) / 2), saved = []; for (let j = j0 - 3; j <= j0 + 3; j++) { saved.push(P[j].p.clone()); P[j].p.addScaledVector(P[j].U, 4); } const during = g.sightOK(e); for (let j = j0 - 3, k = 0; j <= j0 + 3; j++, k++) P[j].p.copy(saved[k]); R.gateUnit = { before, during, after: g.sightOK(e) }; }
  // F5 shake: amplitude and Reduce Motion
  g.startRun(7); S.run = true; for (let i = 0; i < 30; i++) fr(); { const dev = (rm) => { S.rm = rm; let mx = 0; for (let k = 0; k < 40; k++) { S.shake = .6; S.invul = 1e9; g.upd(0); const a = cam.position.clone(); g.upd(0); S.shake = 0; g.upd(0); const c0 = cam.position.clone(); S.shake = .6; g.upd(0); mx = Math.max(mx, cam.position.distanceTo(c0)); } S.shake = 0; return mx; }; R.shake = { maxOffRM: dev(false), maxRM: dev(true) }; S.rm = false; }
  }
  if (PART === 'read' || PART === 'all') {
  // F6 obstacle readability: first frame an obstacle is visible (in frustum, fog factor < 0.95, unoccluded by road meshes) to impact distance, must be >= speed x 1.2
  const allOut = []; const perSeed = []; let prevT = 0, prevM = 0, prevS = 0; const SEEDS = SEEDS_ARG; for (const sd of SEEDS) { g.startRun(sd, sd === 275 ? 0 : 0); S.run = true; { const seen = new Set(), out = []; const fr3 = new g.THREE.Frustum(), m4 = new g.THREE.Matrix4(), rc = new g.THREE.Raycaster(), wp = new V(), sc = g.scene; let nObs = 0; const solid = [];
    for (let i = 0; i < 14400; i++) { fr(); if (i % 2) continue; cam.updateMatrixWorld(); m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr3.setFromProjectionMatrix(m4); let meshes = null;
      for (const e of g.entities()) { if (!['block', 'wall', 'bar', 'mover'].includes(e.type) || seen.has(e) || e.s < S.s || e.s > S.s + 200) continue; e.m.getWorldPosition(wp); wp.y += .5; if (!fr3.containsPoint(wp)) continue; const dist = wp.distanceTo(cam.position); const fog = sc.fog; if (fog && fog.density && 1 - Math.exp(-((fog.density * dist) ** 2)) >= .95) continue;
        if (!meshes) { meshes = []; g.world.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible && o.geometry?.userData?.pooled !== undefined) meshes.push(o); }); }
        rc.set(cam.position, wp.clone().sub(cam.position).normalize()); rc.far = dist - 1.2; const hits = rc.intersectObjects(meshes, false); const blockedByRoad = hits.length > 0; if (blockedByRoad) continue;
        seen.add(e); out.push({ type: e.type, dist: e.s - S.s, speed: S.speed, need: S.speed * 1.2, s: Math.round(e.s) }); } }
    for (const o of out) allOut.push({ ...o, seed: sd }); const gsx = g.gateStats; perSeed.push({ seed: sd, tried: (gsx.towersTried || 0) - prevT, moved: (gsx.towersMoved || 0) - prevM, skipped: (gsx.towersSkipped || 0) - prevS }); prevT = gsx.towersTried || 0; prevM = gsx.towersMoved || 0; prevS = gsx.towersSkipped || 0; }
  }
  { const out = allOut; const fails = out.filter(o => o.dist < o.need); R.read = { perSeed, seeds: SEEDS.length, gate: { ...g.gateStats }, n: out.length, fails: fails.length, minRatio: Math.min(...out.map(o => o.dist / o.speed)), minDist: Math.min(...out.map(o => o.dist)), worst: fails.slice(0, 3) }; }
  }
  return R;
}, [PART, SEEDS_ARG]);
if (PART !== 'all') { fs.mkdirSync('reports/results/feelParts', { recursive: true }); const tag = PART === 'read' ? 'read_' + SEEDS_ARG.join('-') : PART; fs.writeFileSync(`reports/results/feelParts/${tag}.json`, JSON.stringify(res)); console.log('part', tag, Object.keys(res).join(',')); await b.close(); process.exit(0); }
console.log(JSON.stringify(res, null, 1));
import('./feelRows.mjs').then(()=>{});
const { buildRows } = await import('./feelRows.mjs');
const rows = buildRows(res);
for (const r of rows) console.log(r.status.padEnd(6), r.name, '|', r.worst);
save('feelTests', rows, {});
await b.close();
