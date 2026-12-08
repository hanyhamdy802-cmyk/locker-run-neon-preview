import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 150000 });
const pg = await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now(), { waitUntil: 'load', timeout: 45000 });
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel && window.__silhouetteMask, { timeout: 45000, polling: 300 }).catch(()=>{});
await new Promise(r => setTimeout(r, 2000));
const res = await pg.evaluate(() => {
  const g = window.__g, S = g.S, Rr = window.__dbg.renderer, comp = window.__dbg.composer, cv = Rr.domElement;
  Rr.setPixelRatio(1); Rr.setSize(412, 915, false); comp.setSize(412, 915);
  comp.passes[0].camera.aspect = 412/915; comp.passes[0].camera.updateProjectionMatrix();
  const shot = () => { window.__silhouetteMask(); comp.render(); return cv.toDataURL('image/jpeg', 0.95); };
  window.__startLevel(1); S.paused = false; S.run = true; S.over = false; S.invul = 1;
  let t = 0; while (S.s < 329 && t++ < 4000) { S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; } g.upd(1/30); }
  const withCity = shot();
  window.LOCKER_CITY.remove();
  const noCity = shot();
  window.LOCKER_CITY.install();
  return { s: +S.s.toFixed(1), withCity, noCity };
});
fs.writeFileSync('/downloads/shots/slab-with.jpg', Buffer.from(res.withCity.split(',')[1], 'base64'));
fs.writeFileSync('/downloads/shots/slab-without.jpg', Buffer.from(res.noCity.split(',')[1], 'base64'));
console.log('s=' + res.s);
await pg.close(); await b.disconnect();
