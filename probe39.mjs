import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 360, h: 640 });
const r = await p.evaluate(() => {
  const g = __g, S = g.S, ren = g.renderer;
  g.startRun(7, 0); S.run = true;
  for (let i = 0; i < 60; i++) { S.invul = 1e9; g.upd(1/60); }
  g.advance(11700); for (let i = 0; i < 60; i++) { S.invul = 1e9; g.upd(1/60); }
  const seenM = new Set(); g.world.traverse(o => { if (o.material) for (const m of [].concat(o.material)) seenM.add(m.uuid); });
  const out = [];
  for (let i = 0; i < 400; i++) {
    S.invul = 1e9; g.upd(1/60);
    if (i % 5) continue;
    const g0 = g.geoCreated(), p0 = ren.info.programs ? ren.info.programs.length : -1;
    const t = performance.now(); g.render(); const ms = performance.now() - t;
    const g1 = g.geoCreated(), p1 = ren.info.programs ? ren.info.programs.length : -1;
    const newMats = []; g.world.traverse(o => { if (o.material) for (const m of [].concat(o.material)) if (!seenM.has(m.uuid)) { seenM.add(m.uuid); newMats.push(m.type + ':' + (m.color ? m.color.getHexString() : '')); } });
    out.push({ s: +S.s.toFixed(0), ms: +ms.toFixed(0), newGeo: g1 - g0, newPrograms: p1 - p0, programs: p1, newMats: newMats.slice(0, 4), nNewMats: newMats.length });
  }
  out.sort((a, b2) => b2.ms - a.ms);
  return { top: out.slice(0, 6), n: out.length, progTotal: ren.info.programs ? ren.info.programs.length : -1 };
});
console.log(JSON.stringify(r, null, 1));
await b.close(); process.exit(0);
