// how many obstacles are actually inside the camera frustum at any moment, plus skyline presence
import { open } from './lib.mjs';
const { b, p } = await open({ w: 1080, h: 1920 });
try { await p.waitForFunction(() => window.__avatar && window.__avatar.ready, { timeout: 60000 }); } catch (e) { console.log('NOAVATAR'); }
try { await p.waitForFunction(() => window.__avatar && window.__avatar.ready, { timeout: 60000 }); } catch (e) { console.log('NOAVATAR'); }
const out = await p.evaluate(() => {
  const g = __g, T = g.THREE, S = g.S, LV = [0, 1000, 2500, 5000, 8000, 12000], res = [];
  g.startRun(7, 12); S.run = true;
  for (let i = 0; i < 90; i++) { S.invul = 999; g.upd(1 / 60); }
  g.render();
  const cam = g.camera; cam.updateMatrixWorld(); const fr = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const pts = [];
  for (const e of g.entities()) { if (['coin', 'pu'].includes(e.type)) continue; const v = new T.Vector3(); e.m.getWorldPosition(v); if (fr.containsPoint(v)) pts.push(+e.s.toFixed(0)); }
  const near = pts.filter(v => v - S.s < 70 && v > S.s);
  const near = pts.filter(v => v - S.s < 70 && v > S.s);
  const sk = window.__skyline;
  return { onScreen: pts.length, within70m: near.length, ss: pts.slice(0, 8), skyline: sk ? { visible: sk.visible, y: +sk.position.y.toFixed(1), inScene: !!sk.parent } : null, calls: g.info().calls };
});
console.log(JSON.stringify(out));
await p.screenshot({ path: '/downloads/shot_now.jpg', type: 'jpeg', quality: 95 });
await b.close();
