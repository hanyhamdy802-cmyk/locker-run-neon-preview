import puppeteer from 'puppeteer-core';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 200000 });
const pg = await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 40000 });
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel && window.__silhouetteMask, { timeout: 40000, polling: 200 });
const res = await pg.evaluate(() => {
  const T = window.__THREE, g = window.__g, S = g.S, comp = window.__dbg.composer, Rr = window.__dbg.renderer;
  Rr.setPixelRatio(1); Rr.setSize(412, 915, false); comp.setSize(412, 915);
  const cam = comp.passes[0].camera; cam.aspect = 412/915; cam.updateProjectionMatrix();
  window.__startLevel(1); S.paused = false; S.run = true; S.over = false; S.invul = 1; S.lane = 0; S.x = 0;
  let t = 0; while (t++ < 3000 && S.s < 330) { S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; } g.upd(1/30); }
  g.scene.updateMatrixWorld(true);
  const cp = cam.getWorldPosition(new T.Vector3()); const out = { s: +S.s.toFixed(0), near: [] };
  g.scene.traverse(o => { if (!o.isMesh || !o.material) return; const p = o.getWorldPosition(new T.Vector3()); const d = p.distanceTo(cp);
    if (d > 12) return; const m = o.material;
    out.near.push({ d: +d.toFixed(1), geo: o.geometry.type, w: o.geometry.parameters && o.geometry.parameters.width, h: o.geometry.parameters && o.geometry.parameters.height, r: o.geometry.parameters && o.geometry.parameters.radius, mat: m.type, col: m.color ? m.color.getHexString() : '', op: m.opacity, blend: m.blending, vis: o.visible, map: !!m.map, tris: o.geometry.index ? o.geometry.index.count/3 : (o.geometry.attributes.position ? o.geometry.attributes.position.count/3 : 0), name: o.name || '' }); });
  out.near.sort((a, b) => a.d - b.d);
  return out;
});
console.log(JSON.stringify(res.near.slice(0, 22)));
await pg.close(); await b.disconnect();
