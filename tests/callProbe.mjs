// callProbe: where do the draw calls come from at L6 under a given quality profile?
import { open } from './lib.mjs';
const Q = process.argv[2] || 'LOW';
const { b, p } = await open({ q: Q });
const r = await p.evaluate(async () => {
  const g = __g, S = g.S;
  g.startRun(77, 12005); S.run = true; S.invul = 99;
  for (let i = 0; i < 5; i++) g.upd(1 / 60);
  g.render();
  const calls = g.renderer.info.render.calls, tris = g.renderer.info.render.triangles;
  const per = [];
  for (const c of g.chunks()) {
    let n = 0, road = 0, other = 0;
    c.grp.traverse(o => { if (!o.isMesh || !o.visible) return; const isRoad = o.geometry && o.geometry.attributes && o.geometry.attributes.uv && o.geometry.drawRange.count === 120; n++; if (isRoad) road++; else other++; });
    per.push({ ci: c.ci, behindM: Math.round(S.s - c.ci * (g.CHUNK * 2)), meshes: n, road, other, vis: c.grp.visible });
  }
  let worldMeshes = 0; g.world.children.forEach(o => { if (o.isMesh && o.visible) worldMeshes++; });
  return { calls, tris, per, worldMeshes, profile: g.profile() };
});
console.log(JSON.stringify(r, null, 1));
await b.close();
