import { open } from './lib.mjs';
const { b, p } = await open({ w: 1080, h: 1920 });
try { await p.waitForFunction(() => window.__avatar, { timeout: 60000 }); } catch (e) { console.log('NOAVATAR'); }
const info = await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 12); S.run = true;
  const bn = document.getElementById('banner'); if (bn) { bn.classList.remove('show'); bn.style.visibility = 'hidden'; }
  for (let i = 0; i < 80; i++) { S.invul = 999; g.upd(1 / 60); }
  S.invul = 0; g.upd(1 / 1000); g.render();
  // where is the rider's lowest foot relative to the board top?
  const box = new g.THREE.Box3(); let avatarObj = null;
  g.player.traverse(o => { if (o.isSkinnedMesh && !avatarObj) avatarObj = o; });
  if (avatarObj) box.setFromObject(avatarObj);
  const board = []; g.player.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry' && o.scale.z > .8 && o.scale.z < .95) board.push(o); });
  const bBox = board.length ? new g.THREE.Box3().setFromObject(board[0]) : null;
  return { avatarMinY: +box.min.y.toFixed(3), avatarMaxY: +box.max.y.toFixed(3), boardTop: bBox ? +bBox.max.y.toFixed(3) : null, S: { y: S.y, s: Math.round(S.s), speed: +S.speed.toFixed(2) }, calls: g.info().calls };
});
console.log('geom', JSON.stringify(info));
await p.screenshot({ path: '/downloads/rider_now.jpg', type: 'jpeg', quality: 95 });
console.log('shot /downloads/rider_now.jpg');
await b.close();
