import { open } from './lib.mjs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.waitForFunction(() => window.__avatar, { timeout: 90000 });
const shot = async (kind, at, dist, hgt, file) => {
  const r = await p.evaluate(([kind, at, dist, hgt]) => {
    const g = __g, S = g.S, T = g.THREE; g.startRun(7, at); S.run = true; S.invul = 9999;
    for (let i = 0; i < 25; i++) { S.invul = 9999; g.upd(1 / 60); }
    const e = g.entities().find(e => e.kind === kind && e.m.parent && e.s > S.s + 10 && e.s < S.s + 120);
    if (!e) return null;
    const f = g.sample(e.s - dist), cam = g.camera; cam.fov = 55; cam.updateProjectionMatrix();
    cam.position.copy(f.p).addScaledVector(f.U, hgt).addScaledVector(f.R, -0.6);
    const v = new T.Vector3(); e.m.getWorldPosition(v); v.y += (e.h || 1) * .5; cam.lookAt(v); cam.updateMatrixWorld(); g.render();
    return { kind, s: +e.s.toFixed(1), children: e.m.children.length, h: e.h };
  }, [kind, at, dist, hgt]);
  console.log('S', JSON.stringify(r));
  if (r) await p.screenshot({ path: file, type: 'jpeg', quality: 90 });
};
await shot('sign', 1200, 3.2, 1.25, '/downloads/hz2_sign.jpg');
await shot('barrel', 1200, 3.0, 0.85, '/downloads/hz2_barrel.jpg');
const sh = await p.evaluate(() => {
  const g = __g, S = g.S, T = g.THREE; g.startRun(7, 300); S.run = true;
  for (let i = 0; i < 40; i++) { S.invul = 9999; g.upd(1 / 60); }
  const f = g.sample(S.s - 3.2), cam = g.camera; cam.fov = 55; cam.updateProjectionMatrix();
  cam.position.copy(f.p).addScaledVector(f.U, 0.65).addScaledVector(f.R, -1.2);
  cam.lookAt(g.player.position.clone().setY(g.player.position.y + .1)); cam.updateMatrixWorld();
  const sh = g.riderShadow; const w = sh.position.clone().project(cam);
  g.render();
  return { visible: sh.visible, opacity: sh.material.opacity, order: sh.renderOrder, sx: +((w.x + 1) / 2 * innerWidth).toFixed(0), sy: +((1 - w.y) / 2 * innerHeight).toFixed(0), sY: +sh.position.y.toFixed(2), pY: +g.player.position.y.toFixed(2), sw: +sh.scale.x.toFixed(2) };
});
console.log('SH', JSON.stringify(sh));
await p.screenshot({ path: '/downloads/hz2_shadow.jpg', type: 'jpeg', quality: 90 });
await b.close();
