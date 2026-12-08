import { open } from './lib.mjs';
const { b, p } = await open({ w: 600, h: 900 });
try { await p.waitForFunction(() => window.__g, { timeout: 60000 }); } catch (e) { console.log('NOG'); }
const out = await p.evaluate(() => {
  const g = __g, T = g.THREE, S = g.S; g.startRun(7, 12); S.run = true;
  for (let i = 0; i < 60; i++) { S.invul = 999; g.upd(1 / 60); }
  g.render();
  const ims = []; g.scene.traverse(o => { if (o.isInstancedMesh && o.material && o.material.color && o.material.color.getHex() === 0) ims.push(o); });
  const rep = ims.map(o => { const m = new T.Matrix4(), v = new T.Vector3(), q = new T.Quaternion(), sc = new T.Vector3(); o.getMatrixAt(0, m); m.decompose(v, q, sc);
    return { count: o.count, first: [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)], scale: [+sc.x.toFixed(2), +sc.z.toFixed(2)], visible: o.visible, inScene: !!o.parent, op: o.material.opacity, renderOrder: o.renderOrder, depthTest: o.material.depthTest }; });
  // a block near the player: its world box and the disc under it
  const ents = g.entities().filter(e => e.type === 'block' && e.m.parent && Math.abs(e.s - S.s) < 40);
  const info = ents.slice(0, 2).map(e => { const bb = new T.Box3().setFromObject(e.m); return { s: +e.s.toFixed(1), minY: +bb.min.y.toFixed(3), maxY: +bb.max.y.toFixed(3), pos: [+e.m.position.x.toFixed(2), +e.m.position.y.toFixed(2), +e.m.position.z.toFixed(2)], camY: +g.camera.position.y.toFixed(2) }; });
  return { shadowMeshes: ims.length, rep, info, calls: g.info().calls };
});
console.log(JSON.stringify(out, null, 1));
await b.close();
