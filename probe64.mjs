import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 90000 }).catch(() => {});
const r = await p.evaluate(() => {
  const g = __g, S = g.S, R = window.__rider, P = window.__ridePose;
  g.startRun(7, 0); S.run = true;
  for (let i = 0; i < 120; i++) { S.invul = 1e9; g.upd(1 / 60); }
  const B = {}; window.__avatarModel.traverse(o => { if (o.isBone) B[o.name] = o; });
  const V3 = B.Hips.position.constructor;
  const met = () => {
    R.rideW = 1; for (let i = 0; i < 3; i++) { S.invul = 1e9; g.upd(1 / 60); } window.__lockFeet();
    const w = n => { const v = new V3(); B[n].getWorldPosition(v); return v; };
    const hip = w('Hips'), head = w('Head');
    const t = head.clone().sub(hip); const tilt = Math.acos(Math.max(-1, Math.min(1, t.clone().normalize().dot(new V3(0, 1, 0))))) * 57.2958;
    return { tilt: +tilt.toFixed(1), hipWorldZ: +hip.z.toFixed(3), headZ: +head.z.toFixed(3), hipY: +hip.y.toFixed(3) };
  };
  const out = {};
  for (const k in P) P[k] = 0; out.zero = met();
  for (const k in P) P[k] = 0; P.hips = .5; out.hipsPlus = met();
  for (const k in P) P[k] = 0; P.hips = -.5; out.hipsMinus = met();
  for (const k in P) P[k] = 0; P.spine = .4; out.spine = met();
  return out;
});
console.log(JSON.stringify(r));
await b.close(); process.exit(0);
