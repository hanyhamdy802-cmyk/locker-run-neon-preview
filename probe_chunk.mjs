import puppeteer from 'puppeteer-core';
const URL = 'https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now();
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 120000 });
const pg = await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto(URL, { waitUntil: 'load', timeout: 60000 });
await pg.waitForFunction(() => window.__g && window.__startLevel, { timeout: 60000, polling: 300 }).catch(() => {});
await new Promise(r => setTimeout(r, 1500));
const out = await pg.evaluate(() => {
  const g = window.__g, S = g.S;
  window.__startLevel(1); S.paused = false; S.run = true; S.invul = 1;
  for (let i = 0; i < 900; i++) { S.invul = 1; if (S.over) { S.over = false; S.run = true; } g.upd(1 / 30); }
  const chunks = g.chunks();
  const rows = chunks.slice(0, 3).map((c, ci) => {
    const kids = [];
    c.grp.children.forEach(o => {
      const m = o.material || {};
      const a = o.geometry && o.geometry.attributes ? o.geometry.attributes : {};
      kids.push({ type: o.type, mat: m.type, blend: m.blending, vc: !!m.vertexColors, op: m.opacity, ro: o.renderOrder,
        attrs: Object.keys(a), colorSize: a.color ? a.color.itemSize : null, verts: a.position ? a.position.count : 0 });
    });
    return { ci, kids };
  });
  let anyColorAttr = 0; g.scene.traverse(o => { if (o.geometry && o.geometry.attributes && o.geometry.attributes.color) anyColorAttr++; });
  return { s: +S.s.toFixed(0), chunks: chunks.length, anyColorAttr, rows };
});
console.log(JSON.stringify(out, null, 1));
await pg.close(); await b.disconnect();
