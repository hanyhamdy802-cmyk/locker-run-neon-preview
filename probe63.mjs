import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 90000 }).catch(() => {});
const r = await p.evaluate(() => {
  const g = __g, S = g.S, R = window.__rider, P = window.__ridePose;
  g.startRun(7, 0); S.run = true;
  for (let i = 0; i < 120; i++) { S.invul = 1e9; g.upd(1 / 60); }
  const B = {}; window.__avatarModel.traverse(o => { if (o.isBone) B[o.name] = o; });
  const V3 = B.Hips.position.constructor;
  Object.assign(P, { ru: -0.2, rl: -0.2, rf: 0.3, lu: -0.1, ll: 0, lf: -0.6 });
  const bd = R.board;
  const met = () => {
    R.rideW = 1; for (let i = 0; i < 3; i++) { S.invul = 1e9; g.upd(1 / 60); }
    window.__lockFeet();
    const w = n => { const v = new V3(); B[n].getWorldPosition(v); return v; };
    const hip = B.Hips ? w('Hips') : w('Spine'), head = B.Head ? w('Head') : w('neck'), lf = w('LeftFoot'), rf = w('RightFoot');
    const up = new V3(0, 1, 0);
    const torso = head.clone().sub(hip); const tilt = Math.acos(Math.max(-1, Math.min(1, torso.clone().normalize().dot(up)))) * 57.2958;
    const bl = bd.worldToLocal(hip.clone()), blf = bd.worldToLocal(lf.clone()), brf = bd.worldToLocal(rf.clone());
    const mid = blf.clone().add(brf).multiplyScalar(.5);
    return { tilt: +tilt.toFixed(1), hipZ: +bl.z.toFixed(3), midZ: +mid.z.toFixed(3), hipY: +bl.y.toFixed(3),
      cost: Math.abs(tilt) / 10 + Math.abs(bl.z - mid.z) * 2 };
  };
  const out = { before: met() };
  let best = 0, bc = out.before.cost;
  for (const step of [.3, .2, .15, .1, .05, -.05, -.1, -.15, -.2, -.3]) { P.hips = best + step; const m = met(); if (m.cost < bc - 1e-3) { bc = m.cost; best = P.hips; } }
  P.hips = best; out.best = +best.toFixed(3); out.after = met();
  S.pu.boostT = 0; S.pu.shield = 0; S.invul = 0; for (let i = 0; i < 4; i++) g.upd(1 / 60); g.render();
  return out;
});
console.log(JSON.stringify(r));
await p.screenshot({ path: '/downloads/stance_solved2.png' });
await b.close(); process.exit(0);
