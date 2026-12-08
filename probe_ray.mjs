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
  window.__silhouetteMask(); comp.render(); g.scene.updateMatrixWorld(true);
  const rc = new T.Raycaster(); rc.params.Line = { threshold: 1 }; const out = { s: +S.s.toFixed(0), pts: [] };
  for (const [px, py] of [[200, 820], [200, 880], [120, 820]]) {
    const nd = new T.Vector2((px / 412) * 2 - 1, -(py / 915) * 2 + 1); rc.setFromCamera(nd, cam);
    const hs = rc.intersectObjects(g.scene.children, true).filter(h => h.object.isMesh).slice(0, 5);
    out.pts.push({ px, py, hits: hs.map(h => { const o = h.object, m = o.material, p = o.geometry.parameters || {};
      return { d: +h.distance.toFixed(2), geo: o.geometry.type, w: p.width, h: p.height, mat: m.type, col: m.color ? m.color.getHexString() : '', op: m.opacity, tr: m.transparent, bl: m.blending, vis: o.visible, map: !!m.map, side: m.side }; }) });
  }
  return out;
});
res.pts.forEach(p => p.hits.forEach(h => console.log(p.px+","+p.py+" d="+h.d+" "+h.geo+(h.w?" "+h.w+"x"+h.h:"")+" "+h.mat+" col="+h.col+" op="+h.op+" tr="+h.tr+" bl="+h.bl+" vis="+h.vis+" map="+h.map+" side="+h.side)));
await pg.close(); await b.disconnect();
