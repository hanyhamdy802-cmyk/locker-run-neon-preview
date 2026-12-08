import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 200000 });
const pg = await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 40000 });
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel && window.__silhouetteMask, { timeout: 40000, polling: 200 });
const res = await pg.evaluate(() => {
  const g = window.__g, S = g.S, Rr = window.__dbg.renderer, comp = window.__dbg.composer, cv = Rr.domElement;
  Rr.setPixelRatio(1); Rr.setSize(412, 915, false); comp.setSize(412, 915);
  comp.passes[0].camera.aspect = 412/915; comp.passes[0].camera.updateProjectionMatrix();
  window.__startLevel(1); S.paused = false; S.run = true; S.over = false; S.invul = 1; S.lane = 0; S.x = 0;
  let t = 0; while (t++ < 3000 && S.s < 330) { S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; } g.upd(1/30); }
  const quad = []; g.scene.traverse(o => { if (o.isMesh && o.material && o.material.isMeshBasicMaterial && o.material.blending === 2 && o.material.transparent && o.material.opacity > 0.5) quad.push(o); });
  const out = { s: +S.s.toFixed(0), quads: quad.length, geo: quad.map(o => [o.geometry.type, o.geometry.parameters && o.geometry.parameters.width, o.geometry.parameters && o.geometry.parameters.height, o.material.color.getHexString(), o.material.opacity, o.visible]) };
  const grab = () => { window.__silhouetteMask(); comp.render(); const c = document.createElement('canvas'); c.width = 412; c.height = 915; c.getContext('2d').drawImage(cv, 0, 0);
    const d = c.getContext('2d').getImageData(150, 760, 110, 150).data; let s = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { s += Math.max(d[i], d[i+1], d[i+2]); n++; } return { v: +(s/n).toFixed(2), img: c.toDataURL('image/jpeg', 0.9) }; };
  const f = {}; let r = grab(); out.base = r.v; f.base = r.img;
  quad.forEach(o => o.visible = false); r = grab(); out.hidden = r.v; f.hide = r.img;
  quad.forEach(o => o.visible = true);
  return { out, f };
});
fs.writeFileSync('/downloads/shots/pool-base.jpg', Buffer.from(res.f.base.split(',')[1], 'base64'));
fs.writeFileSync('/downloads/shots/pool-hide.jpg', Buffer.from(res.f.hide.split(',')[1], 'base64'));
console.log(JSON.stringify(res.out));
await pg.close(); await b.disconnect();
