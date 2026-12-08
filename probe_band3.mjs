import puppeteer from 'puppeteer-core';
import fs from 'fs';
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
  const draw = () => { window.__silhouetteMask(); comp.render(); const c = document.createElement('canvas'); c.width = 412; c.height = 915; c.getContext('2d').drawImage(cv, 0, 0); return c; };
  draw(); draw(); draw();
  const prof = c => { const d = c.getContext('2d').getImageData(0, 820, 412, 1).data; const o = [];
    for (let x = 40; x < 372; x += 8) { const i = x * 4; o.push(Math.max(d[i], d[i+1], d[i+2])); } return o; };
  const out = { s: +S.s.toFixed(0) }; const f = {};
  let c = draw(); out.base = prof(c); f.base = c.toDataURL('image/jpeg', 0.9);
  // candidates
  const cands = [];
  g.scene.traverse(o => { if (!o.isMesh || !o.material) return; const m = o.material; const p = o.geometry.parameters || {};
    if (p.width === 1.5 && p.height === 3.4) cands.push([o, 'pool15x34']);
    if (m.transparent && m.color && m.color.getHexString() === '000000') cands.push([o, 'blackTransparent']);
    if (o.geometry.index && o.geometry.index.count / 3 > 40000 && m.isMeshLambertMaterial) cands.push([o, 'lambert44k']); });
  if (g.riderShadow) cands.push([g.riderShadow, 'riderShadow']);
  out.cands = cands.map(x => x[1] + ':' + x[0].visible);
  for (const [o, tag] of cands) { const w = o.visible; o.visible = false; c = draw(); out[tag] = prof(c); f[tag] = c.toDataURL('image/jpeg', 0.9); o.visible = w; }
  return { out, f };
});
for (const [k, v] of Object.entries(res.f)) fs.writeFileSync(`/downloads/shots/b3-${k}.jpg`, Buffer.from(v.split(',')[1], 'base64'));
console.log(JSON.stringify(res.out));
await pg.close(); await b.disconnect();
