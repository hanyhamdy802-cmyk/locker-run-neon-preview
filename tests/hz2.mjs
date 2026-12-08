import { open } from './lib.mjs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.waitForFunction(() => window.__avatar, { timeout: 90000 });
for (const k of ['sign', 'pillar', 'cone']) {
  let found = null;
  for (const at of [1200, 2600, 4200, 6800, 9600, 13000]) {
    found = await p.evaluate(([k, at]) => {
      const g = __g, S = g.S, T = g.THREE; g.startRun(7, at); S.run = true; S.invul = 9999;
      for (let i = 0; i < 25; i++) { S.invul = 9999; g.upd(1 / 60); }
      const e = g.entities().find(e => e.kind === k && e.m.parent && e.s > S.s + 10 && e.s < S.s + 120);
      if (!e) return null;
      const f = g.sample(e.s - 4.6), cam = g.camera; cam.fov = 62; cam.updateProjectionMatrix();
      cam.position.copy(f.p).addScaledVector(f.U, 0.9).addScaledVector(f.R, -1.5);
      const v = new T.Vector3(); e.m.getWorldPosition(v); v.y += (e.h || 1) * .45;
      cam.lookAt(v); cam.updateMatrixWorld(); g.render();
      return { kind: k, at, s: +e.s.toFixed(1), h: e.h };
    }, [k, at]);
    if (found) break;
  }
  console.log('SHOT', JSON.stringify(found));
  if (found) await p.screenshot({ path: `/downloads/hz_${k}.jpg`, type: 'jpeg', quality: 88 });
}
const d = await p.evaluate(() => {
  const g = __g, S = g.S, T = g.THREE; g.startRun(7, 300); S.run = true;
  for (let i = 0; i < 40; i++) { S.invul = 9999; g.upd(1 / 60); }
  const sh = g.scene.children.find(o => o.material === g.riderShadowMat || (o.geometry && o.geometry.parameters && o.geometry.parameters.width === .55));
  const f = g.sample(S.s - 2.6), cam = g.camera; cam.fov = 62; cam.updateProjectionMatrix();
  cam.position.copy(f.p).addScaledVector(f.U, 0.75).addScaledVector(f.R, -1.7);
  const v = g.player.position.clone(); v.y += .2; cam.lookAt(v); cam.updateMatrixWorld();
  let bb = null, ro = null, op = null;
  if (sh) { sh.material.color.set(0xff0000); sh.material.opacity = 1; ro = sh.renderOrder; op = sh.material.opacity;
    sh.updateMatrixWorld(true); bb = new T.Box3().setFromObject(sh).getSize(new T.Vector3()); }
  g.render();
  return { found: !!sh, renderOrder: ro, size: bb ? { x: +bb.x.toFixed(2), y: +bb.y.toFixed(2), z: +bb.z.toFixed(2) } : null, playerY: +g.player.position.y.toFixed(2), sY: sh ? +sh.position.y.toFixed(2) : null, pY: +g.player.position.y.toFixed(2) };
});
console.log('SHADOW', JSON.stringify(d));
await p.screenshot({ path: '/downloads/hz_shadow_red.jpg', type: 'jpeg', quality: 88 });
await b.close();
