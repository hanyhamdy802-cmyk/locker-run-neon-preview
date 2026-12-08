import { open } from './lib.mjs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.waitForFunction(() => window.__avatar, { timeout: 90000 });
const r = await p.evaluate(() => {
  const g = __g, S = g.S, T = g.THREE; g.startRun(7, 300); S.run = true;
  for (let i = 0; i < 40; i++) { S.invul = 9999; g.upd(1 / 60); }
  const sh = g.riderShadow; sh.updateMatrixWorld(true);
  const bb = new T.Box3().setFromObject(sh).getSize(new T.Vector3());
  const f = g.sample(S.s - 3.2), cam = g.camera; cam.fov = 55; cam.updateProjectionMatrix();
  cam.position.copy(f.p).addScaledVector(f.U, 0.65).addScaledVector(f.R, -1.2);
  cam.lookAt(g.player.position.clone().setY(g.player.position.y + .1)); cam.updateMatrixWorld(); g.render();
  return { size: [+bb.x.toFixed(2), +bb.y.toFixed(2), +bb.z.toFixed(2)], visible: sh.visible, opacity: sh.material.opacity, order: sh.renderOrder };
});
console.log('SHADOW', JSON.stringify(r));
await p.screenshot({ path: '/downloads/shadow_final.jpg', type: 'jpeg', quality: 92 });
/* gameplay camera frame */
const g2 = await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 240); S.run = true;
  for (let i = 0; i < 40; i++) { S.invul = 9999; g.upd(1 / 60); }
  g.render(); return { calls: g.info().calls };
});
console.log('GAME', JSON.stringify(g2));
await p.screenshot({ path: '/downloads/shadow_game.jpg', type: 'jpeg', quality: 92 });
await b.close();
