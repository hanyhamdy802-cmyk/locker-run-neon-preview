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
  window.LOCKER_CITY.remove();               // isolate the level city
  const rows = [];
  g.scene.updateMatrixWorld(true);
  g.scene.traverse(o => {
    if (!o.isMesh && !o.isInstancedMesh) return;
    const m = o.material; if (!m || !o.geometry || !o.geometry.boundingBox) { if (o.geometry && !o.geometry.boundingBox) o.geometry.computeBoundingBox(); }
    if (!o.geometry || !o.geometry.boundingBox) return;
    const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    const c = bb.getCenter(new cam.position.constructor());
    const size = bb.getSize(new cam.position.constructor());
    const d = c.distanceTo(cam.position);
    if (d > 90 || Math.max(size.x, size.y, size.z) < 8) return;
    const p = c.clone().project(cam);
    if (Math.abs(p.x) > 1.6 || Math.abs(p.y) > 1.6) return;
    let chain = [], q = o; while (q && chain.length < 5) { chain.push(q.name || q.type); q = q.parent; }
    rows.push({ chain: chain.join('<'), mat: m.type, col: m.color ? m.color.getHexString() : '-', vcol: !!(o.geometry.attributes.color), tri: Math.round((o.geometry.attributes.position.count||0)/3), d: Math.round(d), w: +size.x.toFixed(0), h: +size.y.toFixed(0) });
  });
  rows.sort((a, b2) => b2.d - a.d);
  return { s: +S.s.toFixed(0), n: rows.length, rows: rows.slice(0, 12) };
});
console.log(JSON.stringify(out, null, 1));
await pg.close(); await b.disconnect();
