import puppeteer from 'puppeteer-core';
const URL = process.argv[2] || ('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now());
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 90000 });
const pg = await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto(URL, { waitUntil: 'load', timeout: 45000 });
await new Promise(r => setTimeout(r, 4000));
const out = await pg.evaluate(() => {
  const g = window.__g, C = window.LOCKER_CITY;
  const objs = [];
  g.scene.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && o.material && !Array.isArray(o.material)) objs.push(o); });
  const read = () => objs.map(o => {
    const m = o.material;
    return [m.color ? m.color.getHexString() : '', m.emissive ? m.emissive.getHexString() : '', m.emissiveIntensity ?? '', m.opacity ?? '', String(m.fog)].join(',');
  });
  const before = read();
  C.remove();
  const without = read();
  C.install();
  const after = read();
  const changedByRemove = [], changedByInstall = [];
  for (let i = 0; i < objs.length; i++) {
    if (before[i] !== without[i]) changedByRemove.push({ name: objs[i].name || objs[i].type, before: before[i], without: without[i] });
    if (without[i] !== after[i]) changedByInstall.push({ name: objs[i].name || objs[i].type, without: without[i], after: after[i] });
  }
  const coin = objs.find(o => o.material === undefined) || null;
  return { tracked: objs.length, changedByRemove, changedByInstall,
    coinMats: [...new Set(objs.filter(o => /coin/i.test(o.name || '')).map(o => (o.material.emissive ? o.material.emissive.getHexString() : '') + '/' + o.material.emissiveIntensity))] };
});
console.log(JSON.stringify(out, null, 1));
await pg.close(); await b.disconnect();
