import { open } from './lib.mjs';
const { b, p } = await open({ w: 900, h: 1600 });
try { await p.waitForFunction(() => window.__g && window.__g.chunks, { timeout: 60000 }); } catch (e) { console.log('NOG'); }
const out = await p.evaluate(() => {
  const g = __g, T = g.THREE, S = g.S; g.startRun(7, 12); S.run = true;
  for (let i = 0; i < 120; i++) { S.invul = 999; g.upd(1 / 60); }
  g.render();
  const rc = new T.Raycaster(); rc.far = 6;
  const byType = {}; const all = [];
  const chunks = g.chunks();
  for (const ch of chunks) {
    for (const e of ch.ents) {
      if (e.type === 'coin' || e.type === 'pu' || !e.m.parent) continue;
      const bb = new T.Box3().setFromObject(e.m);
      const c = bb.getCenter(new T.Vector3());
      const origin = new T.Vector3(c.x, bb.min.y + 0.002, c.z);
      rc.set(origin, new T.Vector3(0, -1, 0));
      const roadMesh = ch.grp.children[0];
      const hits = rc.intersectObject(roadMesh, false).filter(h => { let o = h.object; while (o) { if (o === e.m) return false; o = o.parent; } return true; });
      const gap = hits.length ? +(origin.y - hits[0].point.y).toFixed(4) : null;
      const rec = { type: e.type, gapCm: gap === null ? null : +(gap * 100).toFixed(1), s: Math.round(e.s), h: e.h || null };
      (byType[e.type] = byType[e.type] || []).push(rec); all.push(rec);
    }
  }
  const summary = {}; for (const k in byType) { const v = byType[k].map(r => r.gapCm).filter(x => x !== null); summary[k] = { n: byType[k].length, max: v.length ? Math.max(...v) : null, min: v.length ? Math.min(...v) : null, nulls: byType[k].length - v.length }; }
  // shadow mesh presence
  let shadowMeshes = 0, shadowTris = 0;
  g.scene.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0 && o.material.transparent && o.geometry && o.geometry.attributes.position && !o.geometry.attributes.normal) { shadowMeshes++; shadowTris += o.geometry.attributes.position.count; } });
  const gs = (window.__groundStats || []); const before = {}; for (const r of gs) { const k = r.t + '|h' + r.h; (before[k] = before[k] || []).push(r.beforeCm); }
  const beforeMax = {}; for (const k in before) beforeMax[k] = Math.max(...before[k]);
  return { summary, beforeMax, shadowMeshes, calls: g.info().calls, n: all.length };
});
console.log(JSON.stringify(out, null, 1));
await b.close();
