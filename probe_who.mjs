import puppeteer from 'puppeteer-core';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 150000 });
const pg = await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now(), { waitUntil: 'load', timeout: 45000 });
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel, { timeout: 45000, polling: 300 }).catch(()=>{});
await new Promise(r => setTimeout(r, 2000));
const out = await pg.evaluate(() => {
  const g = window.__g, S = g.S, comp = window.__dbg.composer, cam = comp.passes[0].camera;
  window.__startLevel(1); S.paused = false; S.run = true; S.over = false; S.invul = 1;
  let t = 0; while (S.s < 329 && t++ < 4000) { S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; } g.upd(1/30); }
  window.LOCKER_CITY.remove();
  const V = cam.position.constructor, M4 = cam.matrixWorld.constructor;
  const rows = [];
  g.scene.updateMatrixWorld(true);
  g.scene.traverse(o => {
    if (!o.isMesh && !o.isInstancedMesh) return;
    const geo = o.geometry; if (!geo) return;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const bb0 = geo.boundingBox; if (!bb0) return;
    const m = o.material; if (!m) return;
    const mats = Array.isArray(m) ? m : [m];
    const cand = [];
    if (o.isInstancedMesh) {
      const A = o.instanceMatrix.array;
      for (let i = 0; i < o.count; i += Math.max(1, Math.floor(o.count / 40))) {
        const m4 = new M4().fromArray(A, i * 16);
        cand.push(bb0.clone().applyMatrix4(m4).applyMatrix4(o.matrixWorld));
      }
    } else cand.push(bb0.clone().applyMatrix4(o.matrixWorld));
    for (const bb of cand) {
      const c = bb.getCenter(new V()), sz = bb.getSize(new V());
      if (Math.max(sz.x, sz.y, sz.z) < 7) continue;
      const d = c.distanceTo(cam.position); if (d > 120) continue;
      const p = c.clone().project(cam); if (Math.abs(p.x) > 1.4 || Math.abs(p.y) > 1.4) continue;
      let chain = [], q = o; while (q && chain.length < 4) { chain.push(q.name || q.type); q = q.parent; }
      rows.push({ chain: chain.join('<'), mat: mats[0].type, map: !!mats[0].map, emis: mats[0].emissive ? mats[0].emissive.getHexString() : '-', col: mats[0].color ? mats[0].color.getHexString() : '-', vcol: !!geo.attributes.color, d: Math.round(d), size: [Math.round(sz.x), Math.round(sz.y), Math.round(sz.z)] });
      break;
    }
  });
  rows.sort((a, b2) => b2.d - a.d);
  return { s: +S.s.toFixed(0), n: rows.length, rows: rows.slice(0, 12) };
});
console.log(JSON.stringify(out, null, 1));
await pg.close(); await b.disconnect();
