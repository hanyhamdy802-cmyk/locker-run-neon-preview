import puppeteer from 'puppeteer-core';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 200000 });
const pg = await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 40000 });
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel && window.__silhouetteMask, { timeout: 40000, polling: 200 });
const res = await pg.evaluate(() => {
  const g = window.__g, S = g.S, comp = window.__dbg.composer, Rr = window.__dbg.renderer, cv = Rr.domElement;
  Rr.setPixelRatio(1); Rr.setSize(412, 915, false); comp.setSize(412, 915);
  const cam = comp.passes[0].camera; cam.aspect = 412/915; cam.updateProjectionMatrix();
  window.__startLevel(1); S.paused = false; S.run = true; S.over = false; S.invul = 1; S.lane = 0; S.x = 0;
  let t = 0; while (t++ < 3000 && S.s < 330) { S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; } g.upd(1/30); }
  const prof = () => { window.__silhouetteMask(); comp.render(); const c = document.createElement('canvas'); c.width = 412; c.height = 915; c.getContext('2d').drawImage(cv, 0, 0);
    const d = c.getContext('2d').getImageData(0, 820, 412, 1).data; const o = []; for (let x = 40; x < 372; x += 16) { const i = x * 4; o.push(Math.max(d[i], d[i+1], d[i+2])); } return o; };
  prof(); prof();
  const out = { s: +S.s.toFixed(0), base: prof(), hidden: [] };
  const list = []; g.scene.traverse(o => { if (o.isMesh && o.material && o.material.transparent && o.material.blending === 2) list.push(o); });
  out.count = list.length; out.types = [...new Set(list.map(o => o.material.type))];
  list.forEach(o => o.visible = false); out.allOff = prof(); list.forEach(o => o.visible = true);
  // one material type at a time
  for (const ty of out.types) { const sub = list.filter(o => o.material.type === ty); sub.forEach(o => o.visible = false); out['off_' + ty] = prof(); sub.forEach(o => o.visible = true); }
  return out;
});
console.log(JSON.stringify(res));
await pg.close(); await b.disconnect();
