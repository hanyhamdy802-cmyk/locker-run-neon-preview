import puppeteer from 'puppeteer-core';
const URL = process.argv[2] || ('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now());
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 90000 });
const pg = await b.newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 160)));
pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 160)); });
await pg.setCacheEnabled(false);
await pg.goto(URL, { waitUntil: 'load', timeout: 45000 });
await new Promise(r => setTimeout(r, 4000));
const out = await pg.evaluate(() => {
  const g = window.__g;
  const res = { hasG: !!g, city: typeof window.LOCKER_CITY, scripts: [...document.scripts].map(s => (s.src || '').split('/').pop()) };
  if (g) {
    let named = 0, meshes = 0; g.scene.traverse(o => { if (o.name && /city/i.test(o.name)) named++; if (o.isMesh) meshes++; });
    res.sceneMeshes = meshes; res.cityNamed = named;
    if (window.LOCKER_CITY && window.LOCKER_CITY.install) { try { window.LOCKER_CITY.install(); } catch (e) { res.installErr = String(e).slice(0, 160); } }
    let after = 0; g.scene.traverse(o => { if (o.isMesh) after++; });
    res.afterInstallMeshes = after;
  }
  return res;
});
console.log(JSON.stringify({ out, errs: errs.slice(0, 4) }, null, 1));
await pg.close(); await b.disconnect();
