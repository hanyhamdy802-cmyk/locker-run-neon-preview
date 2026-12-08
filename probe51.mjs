import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 450, h: 800 });
const r = await p.evaluate(() => {
  const g = __g, S = g.S, ren = g.renderer;
  g.startRun(7, 0); S.run = true; const out = [];
  for (let i = 0; i < 40000 && S.s < 15000; i++) { S.invul = 1e9; g.upd(1/60); if (i % 300) continue;
    const t = performance.now(); g.render(); const ms = performance.now() - t;
    out.push({ s: +S.s.toFixed(0), lvl: g.levelAt(S.s) + 1, ms: +ms.toFixed(0), calls: ren.info.render.calls, tris: ren.info.render.triangles, geos: ren.info.memory.geometries, tex: ren.info.memory.textures }); }
  const slow = out.filter(o => o.ms > 100);
  return { slow, n: out.length, maxCalls: Math.max(...out.map(o => o.calls)), maxTris: Math.max(...out.map(o => o.tris)) };
});
console.log(JSON.stringify(r, null, 1));
await b.close(); process.exit(0);
