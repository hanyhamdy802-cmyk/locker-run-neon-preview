import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 450, h: 800 });
const r = await p.evaluate(() => {
  const g = __g, S = g.S, ren = g.renderer;
  g.startRun(7, 0); S.run = true;
  const seenM = new Set(); const mats = () => { let n = 0; g.world.traverse(o => { if (o.material) for (const m of [].concat(o.material)) { if (!seenM.has(m.uuid)) { seenM.add(m.uuid); n++; } } }); return n; };
  mats(); const out = []; let frame = 0;
  for (let i = 0; i < 40000 && S.s < 15000; i++) { S.invul = 1e9; g.upd(1/60); frame++; if (i % 300) continue;
    const g0 = g.geoCreated(), m0 = mats(); const p0 = ren.info.programs ? ren.info.programs.length : -1;
    const t = performance.now(); g.render(); const ms = performance.now() - t;
    const g1 = g.geoCreated(), m1 = mats(); const p1 = ren.info.programs ? ren.info.programs.length : -1;
    if (ms > 100) out.push({ s: +S.s.toFixed(0), lvl: g.levelAt(S.s) + 1, ms: +ms.toFixed(0), newGeo: g1 - g0, newMats: m1 - m0, newProgs: p1 - p0, progs: p1 }); }
  return { slow: out, finalS: +S.s.toFixed(0), renders: Math.floor(frame / 300) };
});
console.log(JSON.stringify(r, null, 1));
await b.close(); process.exit(0);
