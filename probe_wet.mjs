import puppeteer from 'puppeteer-core';
const URL = process.argv[2] || ('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now());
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
  const stats = { meshes: 0, vertexColor4: 0, additive: 0, additiveVC: 0, samples: [] };
  g.scene.traverse(o => {
    if (!o.isMesh) return; stats.meshes++;
    const m = o.material; if (!m) return;
    const ca = o.geometry && o.geometry.attributes && o.geometry.attributes.color;
    if (ca && ca.itemSize === 4) stats.vertexColor4++;
    if (m.blending === 2) stats.additive++;
    if (m.blending === 2 && ca && ca.itemSize === 4) { stats.additiveVC++; if (stats.samples.length < 4) stats.samples.push({ verts: ca.count, opacity: m.opacity, transparent: m.transparent, visible: o.visible, renderOrder: o.renderOrder, cols: Array.from(ca.array.slice(0, 8)).map(v => +v.toFixed(3)) }); }
  });
  return { s: +S.s.toFixed(0), wetAdded: window.__wetAdded || 0, wetEmpty: window.__wetEmpty || 0, stats };
});
console.log(JSON.stringify(out, null, 1));
await pg.close(); await b.disconnect();
