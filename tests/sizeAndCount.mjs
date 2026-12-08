import { open } from './lib.mjs';
const { b, p } = await open({ w: 1080, h: 1920 });
try { await p.waitForFunction(() => window.__avatar, { timeout: 90000 }); } catch (e) { console.log('NOAVATAR'); }
const out = await p.evaluate(() => {
  const g = __g, T = g.THREE, S = g.S; g.startRun(7, 12); S.run = true;
  const bn = document.getElementById('banner'); if (bn) { bn.classList.remove('show'); bn.style.visibility = 'hidden'; }
  for (let i = 0; i < 90; i++) { S.invul = 999; g.upd(1 / 60); }
  S.invul = 0; g.upd(1 / 1000); g.render();
  const cam = g.camera; cam.updateMatrixWorld(); const H = window.innerHeight, W = window.innerWidth;
  const proj = (v) => { const q = v.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
  // px height at 35 m for every hazard kind present
  const f35 = g.sample(S.s + 35); const px35 = {};
  for (const e of g.entities()) { if (e.type === 'coin' || e.type === 'pu' || !e.m.parent || !e.kind) continue;
    const base = f35.p.clone().addScaledVector(f35.R, (e.lane || 0) * 3.2);
    const a = proj(base.clone()), b2 = proj(base.clone().addScaledVector(f35.U, e.h));
    px35[e.kind] = { hM: e.h, px35: Math.round(Math.abs(a[1] - b2[1])) }; }
  // visible-road on-screen count: inside the road edges at that depth and below the horizon
  const fr = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const horizonY = proj(g.sample(S.s + 400).p.clone().addScaledVector(g.sample(S.s + 400).U, 0))[1];
  let inFrustum = 0, onRoad = 0; const kinds = {};
  for (const e of g.entities()) { if (e.type === 'coin' || e.type === 'pu' || !e.m.parent) continue;
    const v = new T.Vector3(); e.m.getWorldPosition(v); if (!fr.containsPoint(v)) continue; inFrustum++;
    const d = e.s - S.s; if (d < 1 || d > 90) continue;
    const f = g.sample(e.s); const edgeL = proj(f.p.clone().addScaledVector(f.R, -6.2)), edgeR = proj(f.p.clone().addScaledVector(f.R, 6.2));
    const sc = proj(v);
    if (sc[0] < edgeL[0] - 4 || sc[0] > edgeR[0] + 4) continue;   // off the visible road width
    if (sc[1] > H - 40) continue;                                   // behind the HUD strip
    onRoad++; const k = e.kind || e.type; kinds[k] = (kinds[k] || 0) + 1; }
  return { px35, inFrustum, onRoad, kinds, distinctOnRoad: Object.keys(kinds).length, calls: g.info().calls, screen: [W, H] };
});
console.log('SIZE', JSON.stringify(out));
await p.screenshot({ path: '/downloads/shot_size.jpg', type: 'jpeg', quality: 95 });
console.log('shot /downloads/shot_size.jpg');
await b.close();
