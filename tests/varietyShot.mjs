import { open } from './lib.mjs';
const { b, p } = await open({ w: 1080, h: 1920 });
try { await p.waitForFunction(() => window.__avatar, { timeout: 60000 }); } catch (e) { console.log('NOAVATAR'); }
const info = await p.evaluate(() => {
  const g = __g, T = g.THREE, S = g.S; g.startRun(7, 12); S.run = true;
  const bn = document.getElementById('banner'); if (bn) { bn.classList.remove('show'); bn.style.visibility = 'hidden'; }
  for (let i = 0; i < 90; i++) { S.invul = 999; g.upd(1 / 60); }
  S.invul = 0; g.upd(1 / 1000); g.render();
  g.camera.updateMatrixWorld();
  const fr = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(g.camera.projectionMatrix, g.camera.matrixWorldInverse));
  const kinds = {}; let onScreen = 0;
  for (const e of g.entities()) { if (e.type === 'coin' || e.type === 'pu' || !e.m.parent) continue; const v = new T.Vector3(); e.m.getWorldPosition(v); if (fr.containsPoint(v)) { onScreen++; const k = e.kind || e.type; kinds[k] = (kinds[k] || 0) + 1; } }
  return { onScreen, kinds, distinct: Object.keys(kinds).length, calls: g.info().calls };
});
console.log('VARIETY', JSON.stringify(info));
await p.screenshot({ path: '/downloads/shot_variety.jpg', type: 'jpeg', quality: 95 });
console.log('shot /downloads/shot_variety.jpg');
await b.close();
