// cameraTests (p.27): per module kind: no road clipping, angular speed < 90 deg/s, player in frame. portrait 450x800 plus one 16:9 run.
import { open, save, row } from './lib.mjs';
const kinds = ['straight', 'curve', 'hill', 'esse', 'ramp', 'sweeper', 'spiral', 'loop'];
const R = []; const T = (n, thr, worst, ok, note) => R.push(row('cameraTests', n, thr, worst, ok, note));
for (const [label, w, h] of [['portrait450x800', 450, 800], ['wide1600x900', 1600, 900]]) {
  const { b, p } = await open({ w, h });
  const res = await p.evaluate((kinds) => { const g = __g, S = g.S, THREE = g.THREE; const out = {};
    for (const kd of kinds) { let found = null; for (let seed = 1; seed < 80 && !found; seed++) { const { pts } = g.trackChain(seed, 160); for (let i = 120; i < pts.length - 40; i++) if (pts[i].kind === kd && pts[i + 10].kind === kd) { found = { seed, s: pts[i].s, n: pts.length }; break; } }
      if (!found) { out[kd] = null; continue; }
      g.startRun(found.seed, Math.max(0, found.s - 40)); for (const o of g.entities()) if (!['coin', 'pu'].includes(o.type)) o.s = -1e4; S.invul = 99; S.run = true; S.over = false;
      const pts = g.pts(); let maxAng = 0, outFrame = 0, clip = 0, frames = 0, prev = null, minH = 1e9; const v = new THREE.Vector3(), d = new THREE.Vector3(), fw = new THREE.Vector3();
      const player = g.player;
      for (let i = 0; i < 150; i++) { g.upd(1 / 30); g.camera.updateMatrixWorld(); g.camera.getWorldDirection(fw); if (prev) { const a = Math.acos(Math.min(1, prev.dot(fw))) * 180 / Math.PI * 30; maxAng = Math.max(maxAng, a); } prev = fw.clone();
        const f = g.sample(S.s); v.copy(f.p).addScaledVector(f.U, 1.0 + S.y).addScaledVector(f.R, S.x); v.project(g.camera); if (Math.abs(v.x) > .95 || Math.abs(v.y) > .95 || v.z > 1) outFrame++;
        const c = g.camera.position; const i0 = Math.max(0, Math.floor(S.s / 2) - 12), i1 = Math.min(pts.length - 1, i0 + 40); let hh = 1e9; for (let j = i0; j <= i1; j++) { const q = pts[j]; d.copy(c).sub(q.p); const lat = d.dot(q.R), up = d.dot(q.U), al = d.dot(q.F); if (Math.abs(lat) < 5.4 && Math.abs(al) < 1.2) { hh = Math.min(hh, up); if (up < .15 && up > -.8) clip++; } } if (hh < 1e8) minH = Math.min(minH, hh); frames++; }
      out[kd] = { seed: found.seed, maxAng: +maxAng.toFixed(1), outFrame, clip, frames, minH: +minH.toFixed(2) }; }
    return out; }, kinds);
  for (const kd of kinds) { const r = res[kd]; if (!r) { T(`${label}_${kd}`, 'module found', 'module-not-found', false); continue; }
    T(`${label}_${kd}_angularSpeed`, '< 90 deg/s', r.maxAng + ' deg/s', r.maxAng < 90); T(`${label}_${kd}_playerInFrame`, '0 frames outside |ndc|<0.95', r.outFrame + ' of ' + r.frames, r.outFrame === 0); T(`${label}_${kd}_noClipping`, '0 frames camera inside road slab; min height above surface > 0.15 m', r.clip + ' frames, min height ' + r.minH + ' m', r.clip === 0 && r.minH > .15, 'slab test against road centerline frames only, not tunnel/tower geometry'); }
  await b.close(); }
save('cameraTests', R);
