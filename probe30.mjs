import { open } from './tests/lib.mjs';
const { b, p } = await open();
const res = await p.evaluate(() => {
  const g = __g, S = g.S, cam = g.camera, V = g.THREE.Vector3;
  const fr = () => { S.invul = 1e9; S.over = false; g.upd(1/60); };
  const out = [];
  for (const sd of [7, 11]) {
    g.startRun(sd, 0); S.run = true;
    const seen = new Set(), fr3 = new g.THREE.Frustum(), m4 = new g.THREE.Matrix4(), rc = new g.THREE.Raycaster(), wp = new V(), sc = g.scene;
    for (let i = 0; i < 36000; i++) { fr(); if (i % 2) continue; cam.updateMatrixWorld(); m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr3.setFromProjectionMatrix(m4); let meshes = null;
      for (const e of g.entities()) { if (!['block','wall','bar','mover'].includes(e.type) || seen.has(e) || e.s < S.s || e.s > S.s + 200) continue; e.m.getWorldPosition(wp); wp.y += .5; if (!fr3.containsPoint(wp)) continue; const dist = wp.distanceTo(cam.position); const fog = sc.fog; if (fog && fog.density && 1 - Math.exp(-((fog.density*dist)**2)) >= .95) continue;
        if (!meshes) { meshes = []; g.world.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible && o.geometry?.userData?.pooled !== undefined) meshes.push(o); }); }
        rc.set(cam.position, wp.clone().sub(cam.position).normalize()); rc.far = dist - 1.2; if (rc.intersectObjects(meshes, false).length > 0) continue;
        seen.add(e); out.push({ level: g.levelAt(e.s) + 1, type: e.type, dist: +(e.s - S.s).toFixed(1), speed: +S.speed.toFixed(1), sec: +((e.s - S.s)/S.speed).toFixed(2) }); } }
  }
  const by = {};
  for (const o of out) { const b2 = by[o.level] || (by[o.level] = { level: o.level, n: 0, minSec: 1e9, minDist: 1e9, worst: null, minSpeed: 1e9 }); b2.n++; b2.minSpeed = Math.min(b2.minSpeed, o.speed); if (o.sec < b2.minSec) { b2.minSec = o.sec; b2.worst = o; } b2.minDist = Math.min(b2.minDist, o.dist); }
  return Object.values(by).sort((a,b3)=>a.level-b3.level).map(b2 => ({ ...b2, floor: +(0.55 + (0.35-0.55)*(b2.level-1)/5).toFixed(2), minSpeed: +b2.minSpeed.toFixed(1) }));
});
console.log(JSON.stringify(res));
await b.close(); process.exit(0);
