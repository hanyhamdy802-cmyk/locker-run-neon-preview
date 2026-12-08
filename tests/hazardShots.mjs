import { open } from './lib.mjs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.waitForFunction(() => window.__avatar, { timeout: 90000 });
const kinds = ['sign', 'pillar', 'block', 'crate', 'cone', 'barrel'];
for (const k of kinds) {
  const found = await p.evaluate(([k]) => {
    const g = __g, S = g.S, T = g.THREE; g.startRun(7, 200); S.run = true; S.invul = 9999;
    for (let tries = 0; tries < 60; tries++) {
      g.ensure(S.s + 120);
      for (let i = 0; i < 20; i++) { S.invul = 9999; g.upd(1 / 60); }
      const e = g.entities().find(e => e.kind === k && e.m.parent && e.s > S.s + 12 && e.s < S.s + 110);
      if (!e) continue;
      const f = g.sample(e.s - 4.6), cam = g.camera; cam.fov = 62; cam.updateProjectionMatrix();
      cam.position.copy(f.p).addScaledVector(f.U, 0.9).addScaledVector(f.R, -1.5);
      const v = new T.Vector3(); e.m.getWorldPosition(v); v.y += (e.h || 1) * .45;
      cam.lookAt(v); cam.updateMatrixWorld(); g.render();
      return { kind: k, s: +e.s.toFixed(1), h: e.h, w: +(e.m.scale ? e.m.scale.x : 1).toFixed(2) };
    }
    return null;
  }, [k]);
  console.log('SHOT', JSON.stringify(found));
  if (!found) continue;
  await p.screenshot({ path: `/downloads/hz_${k}.jpg`, type: 'jpeg', quality: 88 });
}
/* rider + shadow from a low three-quarter angle */
const rs = await p.evaluate(() => {
  const g = __g, S = g.S, T = g.THREE; g.startRun(7, 300); S.run = true;
  for (let i = 0; i < 40; i++) { S.invul = 9999; g.upd(1 / 60); }
  const f = g.sample(S.s - 2.6), cam = g.camera; cam.fov = 62; cam.updateProjectionMatrix();
  cam.position.copy(f.p).addScaledVector(f.U, 0.75).addScaledVector(f.R, -1.7);
  const v = g.player.position.clone(); v.y += .2; cam.lookAt(v); cam.updateMatrixWorld(); g.render();
  const sh = g.scene.children.find(o => o.name === 'riderShadow');
  return { playerY: +g.player.position.y.toFixed(2), shadowVisible: !!sh && sh.visible, shadowY: sh ? +sh.position.y.toFixed(2) : null, opacity: sh ? sh.material.opacity : null };
});
console.log('RIDER', JSON.stringify(rs));
await p.screenshot({ path: '/downloads/hz_rider_shadow.jpg', type: 'jpeg', quality: 88 });
await b.close();
