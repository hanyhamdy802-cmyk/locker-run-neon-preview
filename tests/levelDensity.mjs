import { open } from './lib.mjs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.waitForFunction(() => window.__avatar, { timeout: 90000 });
const LV = [['L1', 120], ['L2', 1500], ['L3', 3000], ['L4', 5600], ['L5', 8600], ['L6', 12500]];
const out = [];
for (const [name, at] of LV) {
  const r = await p.evaluate(([at]) => {
    const g = __g, S = g.S, T = g.THREE; g.startRun(7, at); S.run = true; S.invul = 999;
    for (let i = 0; i < 30; i++) { S.invul = 999; g.upd(1 / 60); }
    g.render(); const cam = g.camera; cam.updateMatrixWorld();
    const W = window.innerWidth, H = window.innerHeight;
    const proj = (v) => { const q = v.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
    let onRoad = 0, nearest = 1e9; const kinds = {};
    for (const e of g.entities()) { if (e.type === 'coin' || e.type === 'pu' || !e.m.parent) continue;
      const d = e.s - S.s; if (d < 0.5 || d > 90) continue;
      const f = g.sample(e.s); const v = new T.Vector3(); e.m.getWorldPosition(v); const sc = proj(v);
      const eL = proj(f.p.clone().addScaledVector(f.R, -6.2)), eR = proj(f.p.clone().addScaledVector(f.R, 6.2));
      if (sc[0] < eL[0] - 4 || sc[0] > eR[0] + 4) continue; if (sc[1] > H - 40 || sc[1] < 60) continue;
      onRoad++; nearest = Math.min(nearest, d); const k = e.kind || e.type; kinds[k] = (kinds[k] || 0) + 1; }
    return { level: S.level + 1, s: Math.round(S.s), onRoad, nearest: nearest === 1e9 ? null : +nearest.toFixed(1), kinds, calls: g.info().calls };
  }, [at]);
  out.push({ name, ...r });
}
console.log('DENSITY', JSON.stringify(out));
await b.close();
