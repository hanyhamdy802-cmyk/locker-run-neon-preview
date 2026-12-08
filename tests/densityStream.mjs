import { open } from './lib.mjs';
const { b, p } = await open({ w: 1080, h: 1920 });
try { await p.waitForFunction(() => window.__g, { timeout: 60000 }); } catch (e) { console.log('NOG'); }
const out = await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 12); S.run = true;
  for (let i = 0; i < 60; i++) { S.invul = 999; g.upd(1 / 60); }
  g.ensure(1500); for (let i = 0; i < 40; i++) { S.invul = 999; g.upd(1 / 60); }
  const seen = new Set(); const all = (window.__groundStats || []).filter(r => { if (seen.has(r.s)) return false; seen.add(r.s); return true; }).map(r => ({ s: r.s, type: r.t, h: r.h })).sort((a, b) => a.s - b.s);
  const first = all.length ? all[0].s : null;
  let maxGapS = 0, maxGapAt = null;
  for (let i = 1; i < all.length; i++) { const d = all[i].s - all[i - 1].s; const t = d / g.speedAt((all[i].s + all[i - 1].s) / 2); if (t > maxGapS) { maxGapS = t; maxGapAt = all[i - 1].s; } }
  const win = 30 * g.speedAt(0); const per30 = all.filter(e => e.s <= win).length;
  const gaps = []; for (let i = 1; i < all.length && i < 12; i++) gaps.push(+(all[i].s - all[i - 1].s).toFixed(0));
  const cam = g.camera; const T = g.THREE; cam.updateMatrixWorld(); const fr = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  let onScreen = 0, within70 = 0; const S2 = S.s;
  for (const e of g.entities()) { if (e.type === 'coin' || e.type === 'pu' || !e.m.parent) continue; const v = new T.Vector3(); e.m.getWorldPosition(v); if (fr.containsPoint(v)) { onScreen++; if (e.s - S2 < 70) within70++; } }
  const tgt = null;
  let crash = null;
  if (tgt) { S.invul = 0; S.lane = tgt.lane; S.x = tgt.lane * 3.2; let guard = 0;
    while (guard++ < 4000 && !S.over && S.s < tgt.s + 6) { g.upd(1 / 60); }
    crash = { targetS: tgt.s, targetH: tgt.h, crashS: +S.s.toFixed(2), deltaM: +(S.s - tgt.s).toFixed(2), over: S.over }; }
  return { n: all.length, first, per30: +per30.toFixed(1), maxGapS: +maxGapS.toFixed(2), maxGapAt, gaps, onScreen, within70, gapFilled: g.gateStats.gapFilled, crash, calls: g.info().calls };
});
console.log(JSON.stringify(out));
await b.close();
N.stringify(out));
await b.close();
