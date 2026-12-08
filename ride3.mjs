import puppeteer from 'puppeteer-core';
import fs from 'fs';
const URL = 'https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now();
const LEVELS = (process.argv[2] || '1,2,3,4,5,6').split(',').map(Number);
const METRES = +(process.argv[3] || 900);
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 280000 });
const pg = await b.newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
await pg.setCacheEnabled(false);
await pg.goto(URL, { waitUntil: 'load', timeout: 60000 });
const build = await pg.evaluate(() => [...document.scripts].map(s => s.src).filter(s => /main-/.test(s)).join(','));
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel && window.__silhouetteMask, { timeout: 60000, polling: 300 }).catch(() => {});
await new Promise(r => setTimeout(r, 2000));

const res = await pg.evaluate((LEVELS, METRES) => {
  const T = window.__THREE, g = window.__g, S = g.S, HALF = 5.4;
  const Rr = window.__dbg.renderer, comp = window.__dbg.composer, cv = Rr.domElement;
  Rr.setPixelRatio(1); Rr.setSize(412, 915, false); comp.setSize(412, 915);
  const cam = comp.passes[0].camera; cam.aspect = 412 / 915; cam.updateProjectionMatrix();
  const shot = () => { window.__silhouetteMask(); comp.render(); return cv.toDataURL('image/jpeg', 0.95); };
  const V3 = T.Vector3;
  const ndc = (w) => { const v = w.clone().project(cam); return { x: v.x, y: v.y, z: v.z }; };
  const out = { levels: [], frames: {} };
  for (const lv of LEVELS) {
    window.__startLevel(lv);
    S.paused = false; S.run = true; S.over = false; S.hits = 0; S.slide = 0; S.invul = 1;
    const s0 = S.s; let t = 0, tick = 0, laneFlip = 0;
    const worst = []; let worstAbs = 0;
    const cam0 = g.camera;
    while (S.s - s0 < METRES && tick++ < 4000) {
      S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; }
      if (S.s - s0 > laneFlip * 150) { laneFlip++; S.lane = [-1, 0, 1][laneFlip % 3]; S.lt = 0; }
      g.upd(1 / 30); t += 1 / 30;
      if (tick % 4) continue;
      const f = g.sample(S.s);
      const p = f.p.clone().addScaledVector(f.R, S.x).addScaledVector(f.U, S.y);
      const kl = f.p.clone().addScaledVector(f.R, -(HALF - .10)).addScaledVector(f.U, .02);
      const kr = f.p.clone().addScaledVector(f.R, (HALF - .10)).addScaledVector(f.U, .02);
      const a = ndc(kl), bb = ndc(kr), pp = ndc(p.clone().addScaledVector(f.U, .9));
      const lo = Math.min(a.x, bb.x), hi = Math.max(a.x, bb.x);
      const over = pp.x < lo ? pp.x - lo : (pp.x > hi ? pp.x - hi : 0);
      const r = { t: +t.toFixed(1), s: +S.s.toFixed(1), lane: S.lane, x: +S.x.toFixed(2), playerNdcX: +pp.x.toFixed(3), kerbNdc: [+lo.toFixed(3), +hi.toFixed(3)], over: +over.toFixed(3), behind: +(pp.z > 1).toFixed ? (pp.z > 1) : null };
      if (Math.abs(over) > Math.abs(worstAbs)) {
        worstAbs = over;
        worst.push(r);
        if (worst.length <= 3) out.frames[`L${lv}-t${r.t}-s${r.s}`] = shot();
      }
      if (worst.length < 8 && Math.abs(over) > 0.05) worst.push(r);
    }
    out.levels.push({ level: lv, sEnd: +S.s.toFixed(0), worstAbs: +worstAbs.toFixed(3), worst: worst.slice(0, 8), camIsGameCam: cam === cam0 });
  }
  return out;
}, LEVELS, METRES);
const dir = '/downloads/shots';
for (const [k, v] of Object.entries(res.frames)) fs.writeFileSync(`${dir}/kerb-${k}.jpg`, Buffer.from(v.split(',')[1], 'base64'));
delete res.frames;
console.log('bundle=' + build);
console.log('errs=' + JSON.stringify(errs.slice(0, 2)));
console.log(JSON.stringify(res.levels, null, 1));
await pg.close(); await b.disconnect();
