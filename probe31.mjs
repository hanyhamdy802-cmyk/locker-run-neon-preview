import { open } from './tests/lib.mjs';
const { b, p } = await open();
const res = await p.evaluate(() => {
  const g = __g, S = g.S, cam = g.camera, V = g.THREE.Vector3;
  const fr = () => { S.invul = 1e9; S.over = false; g.upd(1/60); };
  g.startRun(7, 0); S.run = true;
  const fr3 = new g.THREE.Frustum(), m4 = new g.THREE.Matrix4(), rc = new g.THREE.Raycaster(), wp = new V(), sc = g.scene;
  const tally = {}; let meshes = null;
  for (let i = 0; i < 36000; i++) { fr(); if (i % 2) continue; cam.updateMatrixWorld(); m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr3.setFromProjectionMatrix(m4);
    const lv = g.levelAt(S.s) + 1; if (lv < 5) continue;
    for (const e of g.entities()) { if (!['block','wall','bar','mover'].includes(e.type)) continue; const d = e.s - S.s; if (d < S.speed * 1.2 - 2 || d > S.speed * 1.2 + 2) continue;
      e.m.getWorldPosition(wp); wp.y += .5; const dist = wp.distanceTo(cam.position); const fogF = 1 - Math.exp(-((sc.fog.density * dist) ** 2));
      const inF = fr3.containsPoint(wp);
      if (!meshes) { meshes = []; g.world.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible && o.geometry?.userData?.pooled !== undefined) meshes.push(o); }); }
      rc.set(cam.position, wp.clone().sub(cam.position).normalize()); rc.far = dist - 1.2; const occl = rc.intersectObjects(meshes, false).length > 0;
      const t = tally[lv] || (tally[lv] = { n: 0, fog: 0, outFrustum: 0, occluded: 0, clean: 0 });
      t.n++; if (fogF >= .95) t.fog++; if (!inF) t.outFrustum++; if (occl) t.occluded++; if (fogF < .95 && inF && !occl) t.clean++; } }
  return tally;
});
console.log(JSON.stringify(res));
await b.close(); process.exit(0);
