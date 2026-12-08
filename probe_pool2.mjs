import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 200000 });
const pg = await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now(), { waitUntil: 'load', timeout: 45000 });
await pg.waitForFunction(() => window.__g && window.__startLevel && window.__silhouetteMask, { timeout: 45000, polling: 300 }).catch(()=>{});
await new Promise(r => setTimeout(r, 1500));
const res = await pg.evaluate(() => {
  const g = window.__g, S = g.S, Rr = window.__dbg.renderer, comp = window.__dbg.composer, cv = Rr.domElement;
  Rr.setPixelRatio(1); Rr.setSize(412, 915, false); comp.setSize(412, 915);
  comp.passes[0].camera.aspect = 412/915; comp.passes[0].camera.updateProjectionMatrix();
  const col = () => { const c = document.createElement('canvas'); c.width = 412; c.height = 915; c.getContext('2d').drawImage(cv, 0, 0);
    const d = c.getContext('2d').getImageData(150, 760, 110, 150).data; let s = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { s += Math.max(d[i], d[i+1], d[i+2]); n++; } return +(s/n).toFixed(2); };
  const shot = () => { window.__silhouetteMask(); comp.render(); return { v: col(), img: cv.toDataURL('image/jpeg', 0.92) }; };
  window.__startLevel(1); S.paused = false; S.run = true; S.over = false; S.invul = 1;
  let t = 0; while (t++ < 6000 && S.s < 330) { S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; } g.upd(1/30); }
  const out = { s: +S.s.toFixed(0) }; const f = {};
  let r = shot(); out.base = r.v; f.base = r.img;
  const targets = [];
  g.scene.traverse(o => { if (!o.isMesh || !o.material) return; const m = o.material;
    if (m.isMeshBasicMaterial && m.blending === 2 && m.transparent) targets.push({ o, tag: 'additive' + (m.color ? m.color.getHexString() : '') + '_op' + m.opacity });
    else if (m.isMeshLambertMaterial && !m.map && m.color && m.color.getHexString() === '8b8b8b') targets.push({ o, tag: 'lambert8b' }); });
  out.tags = targets.map(t => t.tag);
  for (const t of targets) { const was = t.o.visible; t.o.visible = false; r = shot(); out['hide_' + t.tag] = r.v; f['hide_' + t.tag] = r.img; t.o.visible = was; }
  return { out, f };
});
for (const [k, v] of Object.entries(res.f)) fs.writeFileSync(`/downloads/shots/pool-${k}.jpg`, Buffer.from(v.split(',')[1], 'base64'));
console.log(JSON.stringify(res.out));
await pg.close(); await b.disconnect();
