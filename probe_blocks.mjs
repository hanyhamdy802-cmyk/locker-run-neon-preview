import puppeteer from 'puppeteer-core';
const URL = process.argv[2] || ('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now());
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 200000 });
const pg = await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto(URL, { waitUntil: 'load', timeout: 60000 });
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel, { timeout: 60000, polling: 300 }).catch(() => {});
await new Promise(r => setTimeout(r, 1500));
const out = await pg.evaluate(() => {
  const g = window.__g, S = g.S, comp = window.__dbg.composer;
  const cam = comp.passes[0].camera;
  window.__startLevel(1); S.paused = false; S.run = true; S.over = false; S.invul = 1;
  let t = 0; while (S.s < 329 && t++ < 4000) { S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; } g.upd(1 / 30); }
  const V = cam.position.constructor, box = new (cam.constructor === undefined ? Object : Object)();
  const res = [];
  g.scene.traverse(o => {
    if (!o.isMesh && !o.isInstancedMesh) return;
    const m = o.material; if (!m) return;
    let wp = new V(); o.getWorldPosition(wp);
    const d = wp.distanceTo(cam.position);
    if (d > 220) return;
    let tri = o.geometry && o.geometry.attributes.position ? o.geometry.attributes.position.count / 3 : 0;
    const hasCol = !!(o.geometry && o.geometry.attributes.color);
    const p = wp.clone().project(cam);
    const onScreen = Math.abs(p.x) < 1.2 && Math.abs(p.y) < 1.2 && p.z < 1;
    if (!onScreen) return;
    res.push({ type: o.type, n: o.count || 0, mat: m.type, col: m.color ? m.color.getHexString() : '-', emis: m.emissive ? m.emissive.getHexString() : '-', ei: m.emissiveIntensity ?? '-', vcol: hasCol, map: !!m.map, tri: Math.round(tri), d: Math.round(d), parent: o.parent && o.parent.name || '' });
  });
  res.sort((a, b2) => b2.tri - a.tri);
  return { s: +S.s.toFixed(0), list: res.slice(0, 14) };
});
console.log(JSON.stringify(out, null, 1));
await pg.close(); await b.disconnect();
