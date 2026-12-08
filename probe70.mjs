import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
p.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 200)));
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 90000 }).catch(() => {});
const info = await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 0); S.run = true;
  for (let i = 0; i < 150; i++) { S.invul = 1e9; g.upd(1 / 60); }
  S.pu.boostT = 0; S.pu.shield = 0; S.invul = 0; window.__rigPose = null; g.upd(1 / 60); g.render();
  const m = window.__avatarModel; const V3 = m.position.constructor;
  // lowest skinned vertex in world
  let lo = 1e9; const v = new V3(); const pos = m.getObjectByProperty('isSkinnedMesh', true);
  const sk = []; m.traverse(o => { if (o.isSkinnedMesh) sk.push(o); });
  for (const sm of sk) { const pa = sm.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); sm.applyBoneTransform(i, v); v.applyMatrix4(sm.matrixWorld); if (v.y < lo) lo = v.y; } }
  return { deckWorld: window.__deckWorld, lowestVertexY: +lo.toFixed(4), rigY: +window.__rider.rigRoot.position.y.toFixed(4), boardScale: +window.__rider.board.scale.x.toFixed(2) };
});
console.log('INFO', JSON.stringify(info));
await p.screenshot({ path: '/downloads/rig3_ride.png' });
for (const n of ['ollie','high']) { await p.evaluate(nn => { const R = window.__rig; R.setPose(nn); R.snap(); window.__g.render(); }, n); await p.screenshot({ path: `/downloads/rig3_${n}.png` }); }
await b.close(); process.exit(0);
