import puppeteer from 'puppeteer-core';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 200000 });
const pg = await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now(), { waitUntil: 'load', timeout: 45000 });
await pg.waitForFunction(() => window.__g && window.__startLevel && window.__silhouetteMask, { timeout: 45000, polling: 300 }).catch(()=>{});
await new Promise(r => setTimeout(r, 1500));
const res = await pg.evaluate(() => {
  const T = window.__THREE, g = window.__g, S = g.S, Rr = window.__dbg.renderer, comp = window.__dbg.composer;
  Rr.setPixelRatio(1); Rr.setSize(412, 915, false); comp.setSize(412, 915);
  const cam = comp.passes[0].camera; cam.aspect = 412/915; cam.updateProjectionMatrix();
  window.__startLevel(1); S.paused = false; S.run = true; S.over = false; S.invul = 1;
  let t = 0; while (t++ < 4000 && S.s < 330) { S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; } g.upd(1/30); }
  window.__silhouetteMask(); comp.render(); g.scene.updateMatrixWorld(true);
  const rc = new T.Raycaster(); const out = { s: +S.s.toFixed(0), hits: [] };
  for (const [px, py] of [[206, 860], [150, 860], [260, 860], [206, 780], [206, 640]]) {
    const nd = new T.Vector2((px / 412) * 2 - 1, -(py / 915) * 2 + 1);
    rc.setFromCamera(nd, cam);
    const hs = rc.intersectObjects(g.scene.children, true).filter(h => h.object.isMesh).slice(0, 2);
    for (const h of hs) { const o = h.object, m = o.material;
      out.hits.push({ px, py, d: +h.distance.toFixed(1), mat: m.type, col: m.color ? m.color.getHexString() : '', map: !!m.map, tone: m.toneMapped, op: m.opacity, blend: m.blending, tri: o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3 }); }
  }
  return out;
});
console.log(JSON.stringify(res));
await pg.close(); await b.disconnect();
