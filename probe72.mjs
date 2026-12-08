import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
p.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 300)));
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 90000 }).catch(() => {});
const info = await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 0); S.run = true;
  for (let i = 0; i < 150; i++) { S.invul = 1e9; g.upd(1 / 60); }
  S.pu.boostT = 0; S.pu.shield = 0; S.invul = 0; window.__rigPose = null; g.upd(1 / 60); g.render();
  const m = window.__avatarModel; const V3 = m.position.constructor;
  let lo = 1e9; const v = new V3();
  m.traverse(o => { if (o.isSkinnedMesh) { const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); if (v.y < lo) lo = v.y; } } });
  const bd = window.__rider.board;
  const min = { x: 1e9, y: 1e9, z: 1e9 }, max = { x: -1e9, y: -1e9, z: -1e9 };
  bd.updateMatrixWorld(true);
  bd.traverse(o => { if (o.isMesh && o.geometry) { const pa = o.geometry.attributes.position; const vv = new V3();
    for (let i = 0; i < pa.count; i++) { vv.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); for (const k of ['x','y','z']) { if (vv[k] < min[k]) min[k] = vv[k]; if (vv[k] > max[k]) max[k] = vv[k]; } } } });
  return { boardWorld: [+(max.x-min.x).toFixed(3), +(max.y-min.y).toFixed(3), +(max.z-min.z).toFixed(3)],
    boardMinY: +min.y.toFixed(4), boardMaxY: +max.y.toFixed(4), riderLowestY: +lo.toFixed(4),
    soleGapMm: +((lo - max.y) * 1000).toFixed(2),
    boardPos: bd.position.toArray().map(v => +v.toFixed(3)), boardScale: +bd.scale.x.toFixed(2), rigY: +window.__rider.rigRoot.position.y.toFixed(4) };
});
console.log('INFO', JSON.stringify(info));
await p.screenshot({ path: '/downloads/rig5_ride.png' });
await b.close(); process.exit(0);
