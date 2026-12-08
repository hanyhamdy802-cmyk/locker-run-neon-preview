import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 60000 }).catch(() => {});
const r = await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 0); S.run = true;
  for (let i = 0; i < 150; i++) { S.invul = 1e9; g.upd(1 / 60); }
  S.pu.boostT = 0; S.pu.shield = 0; S.invul = 0; g.upd(1 / 60); g.render();
  const V3 = window.__avatarModel.position.constructor;
  const bd = window.__rider.board; bd.updateMatrixWorld(true);
  const QC = bd.quaternion.constructor;
  const q = bd.getWorldQuaternion(new QC());
  const zAxis = new V3(0, 0, 1).applyQuaternion(q);
  const travel = new V3(0, 0, -1);
  const ang = v => +(Math.acos(Math.max(-1, Math.min(1, Math.abs(v.clone().normalize().dot(travel))))) * 57.2958).toFixed(1);
  const B = {}; window.__avatarModel.traverse(o => { if (o.isBone) B[o.name] = o; });
  const wq = n => { const qq = new QC(); B[n].getWorldQuaternion(qq); return qq; };
  const chest = new V3(1, 0, 0).applyQuaternion(wq('Spine02'));
  const headF = new V3(0, 0, -1).applyQuaternion(wq('Head'));
  const m = window.__avatarModel; let lo = 1e9;
  m.traverse(o => { if (o.isSkinnedMesh) { const pa = o.geometry.attributes.position; const v = new V3();
    for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); if (v.y < lo) lo = v.y; } } });
  const ctr = new V3(0, 0, 0).applyMatrix4(bd.matrixWorld);
  return { boardLongVsTravelDeg: ang(zAxis), boardLongWorld: zAxis.toArray().map(v => +v.toFixed(2)),
    chestVsTravelDeg: ang(chest), headVsTravelDeg: ang(headF),
    soleGapMm: +((lo - ctr.y) * 1000).toFixed(1), deckCentreY: +ctr.y.toFixed(3), lowestY: +lo.toFixed(3) };
});
console.log(JSON.stringify(r));
await p.screenshot({ path: '/downloads/rig6_ride.png' });
await b.close(); process.exit(0);
