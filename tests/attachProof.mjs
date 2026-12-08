// attachment proof: numbers in PLAYER-LOCAL space taken after a render, plus readable ortho views (flat lighting)
import { open } from './lib.mjs';
const { b, p } = await open({ w: 900, h: 900 });
try { await p.waitForFunction(() => window.__avatar, { timeout: 60000 }); } catch (e) { console.log('NOAVATAR'); }
const m = await p.evaluate(() => {
  const g = __g, T = g.THREE, S = g.S; g.startRun(7, 12); S.run = true;
  for (let i = 0; i < 80; i++) { S.invul = 999; g.upd(1 / 60); }
  g.render(); /* matrixWorld fresh, then measure */
  const feet = [], decks = [];
  g.player.traverse(o => {
    if (o.isBone && /ToeBase|Toe_End|Foot/i.test(o.name)) feet.push(o);
    if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry' && o.scale && o.scale.z > .5 && o.scale.z < 1.0) decks.push(o);
  });
  const v = new T.Vector3(); let lo = 1e9, sx = 0, sz = 0;
  for (const f of feet) { f.getWorldPosition(v); g.player.worldToLocal(v); sx += v.x; sz += v.z; if (v.y < lo) lo = v.y; }
  let deckTop = null, dcx = null, dcz = null;
  if (decks.length) { const bb = new T.Box3().setFromObject(decks[0]); const a = g.player.worldToLocal(bb.min.clone()), c = g.player.worldToLocal(bb.max.clone()); deckTop = Math.max(a.y, c.y); dcx = (a.x + c.x) / 2; dcz = (a.z + c.z) / 2; }
  const out = { feetBones: feet.length, decks: decks.length, footLowY_local: +lo.toFixed(4), deckTop_local: deckTop === null ? null : +deckTop.toFixed(4),
    verticalGap: deckTop === null ? null : +(lo - deckTop).toFixed(4), footCentroid_local: [+(sx / feet.length).toFixed(3), +(sz / feet.length).toFixed(3)],
    deckCentroid_local: dcx === null ? null : [+dcx.toFixed(3), +dcz.toFixed(3)], horizontalOffset: dcx === null ? null : +Math.hypot(sx / feet.length - dcx, sz / feet.length - dcz).toFixed(4) };
  // readable ortho: flat unlit material so the silhouette is judged, not the lighting
  const swaps = []; g.avatarTraverse = null;
  g.player.traverse(o => { if (o.isMesh && o.material && !o.material.isMeshBasicMaterial) { swaps.push([o, o.material]); o.material = new T.MeshBasicMaterial({ color: 0xff8a3a, wireframe: false }); } });
  const base = new T.Vector3(); g.player.getWorldPosition(base);
  const cam = new T.OrthographicCamera(-2.0, 2.0, 2.0, -2.0, .01, 60);
  cam.position.set(base.x + 6, base.y + .9, base.z); cam.lookAt(base.x, base.y + .75, base.z); cam.updateProjectionMatrix();
  g.renderer.render(g.scene, cam);
  window.__restore = () => { for (const [o, mt] of swaps) o.material = mt; };
  return out;
});
console.log(JSON.stringify(m));
await p.screenshot({ path: '/downloads/attach_side.jpg', type: 'jpeg', quality: 95 });
await p.evaluate(() => { const g = __g, T = g.THREE, b = new T.Vector3(); g.player.getWorldPosition(b);
  const cam = new T.OrthographicCamera(-2.0, 2.0, 2.0, -2.0, .01, 60); cam.position.set(b.x, b.y + .9, b.z - 6); cam.lookAt(b.x, b.y + .75, b.z); cam.updateProjectionMatrix(); g.renderer.render(g.scene, cam); });
await p.screenshot({ path: '/downloads/attach_front.jpg', type: 'jpeg', quality: 95 });
console.log('shots /downloads/attach_side.jpg /downloads/attach_front.jpg');
await b.close();
