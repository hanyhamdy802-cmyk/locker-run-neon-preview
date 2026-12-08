import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
p.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 200)));
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 60000 }).catch(() => {});
const info = await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 0); S.run = true;
  for (let i = 0; i < 150; i++) { S.invul = 1e9; g.upd(1 / 60); }
  S.pu.boostT = 0; S.pu.shield = 0; S.invul = 0; window.__rigPose = null; g.upd(1 / 60); g.render();
  const m = window.__avatarModel; const V3 = m.position.constructor;
  let lo = 1e9; const v = new V3();
  m.traverse(o => { if (o.isSkinnedMesh) { const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); if (v.y < lo) lo = v.y; } } });
  const bd = window.__rider.board; bd.updateMatrixWorld(true);
  const min = { x: 1e9, y: 1e9, z: 1e9 }, max = { x: -1e9, y: -1e9, z: -1e9 };
  bd.traverse(o => { if (o.isMesh && o.geometry) { const pa = o.geometry.attributes.position; const vv = new V3();
    for (let i = 0; i < pa.count; i++) { vv.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); for (const k of ['x','y','z']) { if (vv[k] < min[k]) min[k] = vv[k]; if (vv[k] > max[k]) max[k] = vv[k]; } } } });
  const B = {}; m.traverse(o => { if (o.isBone) B[o.name] = o; });
  const w = n => { const q = new V3(); B[n].getWorldPosition(q); return q; };
  const hip = w('Hips'), head = w('Head'), sh = w('LeftArm'), lf = w('LeftFoot'), rf = w('RightFoot');
  const tilt = Math.acos(Math.max(-1, Math.min(1, head.clone().sub(hip).normalize().y))) * 57.2958;
  return { soleGapMm: +((lo - max.y) * 1000).toFixed(1), lowestY: +lo.toFixed(3), boardTopY: +max.y.toFixed(3),
    boardDims: [+(max.x-min.x).toFixed(3), +(max.y-min.y).toFixed(3), +(max.z-min.z).toFixed(3)],
    tiltDeg: +tilt.toFixed(1), hipZ: +hip.z.toFixed(3), feetMidZ: +((lf.z + rf.z) / 2).toFixed(3), shoulderZ: +sh.z.toFixed(3), frontFootZ: +lf.z.toFixed(3),
    riderToBoardPct: +(window.__avatar.riderToBoard).toFixed(1) };
});
console.log('INFO', JSON.stringify(info));
await p.screenshot({ path: '/downloads/rig5_ride.png' });
const st = async (name, patch) => { const got = await p.evaluate(pc => { const g = __g, S = g.S;
  g.startRun(7, 0); S.run = true; for (let i = 0; i < 90; i++) { S.invul = 1e9; g.upd(1 / 60); }
  Object.assign(S, pc); S.pu.boostT = 0; S.pu.shield = 0;
  for (let i = 0; i < 50; i++) { Object.assign(S, pc); g.upd(1 / 60); } g.render(); return window.__rigPose; }, patch);
  await p.screenshot({ path: `/downloads/rig5_${name}.png` }); console.log(name, '->', got); };
await st('leanL', { leanHold: 1, leanDir: 1 });
await st('leanR', { leanHold: 1, leanDir: -1 });
await st('ollie', { y: 0.55, vy: 2 });
await st('high', { y: 1.5, vy: 1 });
await st('slide', { slide: 0.4 });
await st('crash', { over: true });
await st('getup', { over: true, overT: 1.5 });
await b.close(); process.exit(0);
