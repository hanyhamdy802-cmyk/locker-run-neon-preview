import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 90000 }).catch(() => {});
const r = await p.evaluate(() => {
  const g = __g, S = g.S, R = window.__rider, P = window.__ridePose;
  g.startRun(7, 0); S.run = true;
  for (let i = 0; i < 120; i++) { S.invul = 1e9; g.upd(1 / 60); }
  const B = {}; window.__avatarModel.traverse(o => { if (o.isBone) B[o.name] = o; });
  const V3 = B.Hips.position.constructor, bd = R.board;
  const w = n => { const v = new V3(); B[n].getWorldPosition(v); return v; };
  const keys = ['ru', 'rl', 'rf', 'lu', 'll', 'lf', 'spine', 'spineY', 'spineZ', 'hips', 'hipsY', 'hipsZ'];
  const met = () => {
    R.rideW = 1; for (let i = 0; i < 3; i++) { S.invul = 1e9; g.upd(1 / 60); }
    window.__lockFeet();
    const hip = w('Hips'), head = w('Head'), lf = w('LeftFoot'), rf = w('RightFoot'), lt = w('LeftToeBase'), rt = w('RightToeBase');
    const t = head.clone().sub(hip).normalize();
    const tilt = Math.acos(Math.max(-1, Math.min(1, t.y))) * 57.2958;
    const fwd = t.z < 0 ? -1 : 1; // +1 if torso leans forward (toward -z)
    const bHip = bd.worldToLocal(hip.clone()), bLf = bd.worldToLocal(lf.clone()), bRf = bd.worldToLocal(rf.clone()), bLt = bd.worldToLocal(lt.clone()), bRt = bd.worldToLocal(rt.clone());
    const midZ = (bLf.z + bRf.z) / 2, midX = (bLf.x + bRf.x) / 2;
    const flat = Math.abs(bLt.y - bLf.y) + Math.abs(bRt.y - bRf.y);
    const offBoard = Math.max(0, Math.abs(bLf.z) - .40) + Math.max(0, Math.abs(bRf.z) - .40) + Math.max(0, Math.abs(bLf.x) - .07) + Math.max(0, Math.abs(bRf.x) - .07);
    const cost = Math.abs(tilt) / 6 + Math.abs(bHip.z - midZ) * 4 + Math.abs(bHip.x - midX) * 2 + flat * 4 + offBoard * 6;
    return { cost: +cost.toFixed(3), tilt: +tilt.toFixed(1), hipZ: +bHip.z.toFixed(3), midZ: +midZ.toFixed(3), flat: +flat.toFixed(3),
      lf: [+bLf.z.toFixed(2), +bLf.x.toFixed(2)], rf: [+bRf.z.toFixed(2), +bRf.x.toFixed(2)], leanFwd: fwd };
  };
  const start = {}; for (const k of keys) start[k] = 0;
  Object.assign(P, start);
  const out = { before: met() };
  let best = { ...start }, bc = out.before.cost;
  for (let pass = 0; pass < 2; pass++) for (const k of keys) for (const step of [.35, .2, .1, -.1, -.2, -.35]) {
    const trial = { ...best, [k]: +(best[k] + step).toFixed(3) };
    Object.assign(P, trial);
    const m = met();
    if (m.cost < bc - 1e-3) { bc = m.cost; best = trial; }
  }
  Object.assign(P, best); out.best = best; out.after = met(); out.cost = +bc.toFixed(3);
  S.pu.boostT = 0; S.pu.shield = 0; S.invul = 0; for (let i = 0; i < 4; i++) g.upd(1 / 60); g.render();
  return out;
});
console.log(JSON.stringify(r, null, 1));
await p.screenshot({ path: '/downloads/stance_solved3.png' });
await b.close(); process.exit(0);
