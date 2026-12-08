import puppeteer from 'puppeteer-core';
import fs from 'fs';
const URL = process.argv[5] || ('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now());
const LV = +(process.argv[2] || 1);
const TARGETS = (process.argv[3] || '210,250,290,330').split(',').map(Number);
const TAG = process.argv[4] || 'bend';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 280000 });
const pg = await b.newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
await pg.setCacheEnabled(false);
await pg.goto(URL, { waitUntil: 'load', timeout: 60000 });
const build = await pg.evaluate(() => [...document.scripts].map(s => s.src).filter(s => /main-/.test(s)).join(','));
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel && window.__silhouetteMask, { timeout: 60000, polling: 300 }).catch(() => {});
await new Promise(r => setTimeout(r, 2000));
const res = await pg.evaluate((LV, TARGETS) => {
  const g = window.__g, S = g.S;
  const Rr = window.__dbg.renderer, comp = window.__dbg.composer, cv = Rr.domElement;
  Rr.setPixelRatio(1); Rr.setSize(412, 915, false); comp.setSize(412, 915);
  comp.passes[0].camera.aspect = 412 / 915; comp.passes[0].camera.updateProjectionMatrix();
  const shot = () => { window.__silhouetteMask(); comp.render(); return cv.toDataURL('image/jpeg', 0.95); };
  window.__startLevel(LV);
  S.paused = false; S.run = true; S.over = false; S.hits = 0; S.slide = 0; S.invul = 1; S.lane = 0; S.lt = 99; S.x = 0;
  const frames = {}; const meta = {};
  let tick = 0; let i = 0;
  const sorted = TARGETS.slice().sort((a, b) => a - b);
  while (i < sorted.length && tick++ < 6000) {
    S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; }
    g.upd(1 / 30);
    if (S.s >= sorted[i]) {
      frames[sorted[i]] = shot();
      meta[sorted[i]] = { s: +S.s.toFixed(1), speed: +S.speed.toFixed(1), x: +S.x.toFixed(2), y: +S.y.toFixed(2) };
      i++;
    }
  }
  return { frames, meta, sEnd: +S.s.toFixed(1) };
}, LV, TARGETS);
for (const [k, v] of Object.entries(res.frames)) fs.writeFileSync(`/downloads/shots/${TAG}-${LV}-${k}.jpg`, Buffer.from(v.split(',')[1], 'base64'));
console.log('bundle=' + build, 'errs=' + JSON.stringify(errs.slice(0, 2)), 'meta=' + JSON.stringify(res.meta));
await pg.close(); await b.disconnect();
