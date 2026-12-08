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
  const res = { wetAdded: window.__wetAdded || 0, chunks: [] };
  for (const c of g.chunks()) {
    const info = { ci: c.ci, kids: c.grp.children.length, vcKids: [], inScene: false };
    let p = c.grp; while (p.parent) { p = p.parent; if (p === g.scene) info.inScene = true; }
    c.grp.children.forEach(o => {
      const m = o.material; if (!m || !m.vertexColors) return;
      const a = o.geometry.attributes;
      info.vcKids.push({ mat: m.type, blend: m.blending, op: m.opacity, attrs: Object.keys(a), colorSize: a.color ? a.color.itemSize : null, colorLen: a.color ? a.color.array.length : null, posLen: a.position ? a.position.length : null, visible: o.visible, ro: o.renderOrder });
    });
    res.chunks.push(info);
  }
  return res;
});
console.log(JSON.stringify(out, null, 1));
await pg.close(); await b.disconnect();
