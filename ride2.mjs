import puppeteer from 'puppeteer-core';
import fs from 'fs';
const URL = 'https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now();
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 280000 });
const pg = await b.newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
await pg.setCacheEnabled(false);
await pg.goto(URL, { waitUntil: 'load', timeout: 60000 });
const build = await pg.evaluate(() => [...document.scripts].map(s => s.src).filter(s => /main-/.test(s)).join(','));
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel && window.__silhouetteMask, { timeout: 60000, polling: 300 }).catch(() => {});
await new Promise(r => setTimeout(r, 2000));

const res = await pg.evaluate(() => {
  const T = window.__THREE, g = window.__g, S = g.S;
  const roadMat = window.__dbg.roadMat; roadMat.side = T.DoubleSide;
  const R = window.__dbg.renderer, comp = window.__dbg.composer, cv = R.domElement;
  R.setPixelRatio(1); R.setSize(412, 915, false); comp.setSize(412, 915);
  comp.passes[0].camera.aspect = 412 / 915; comp.passes[0].camera.updateProjectionMatrix();
  const world = g.scene;
  const down = new T.Vector3(0, -1, 0);
  const shot = () => { window.__silhouetteMask(); comp.render(); return cv.toDataURL('image/jpeg', 0.95); };
  window.__startLevel(1);
  S.paused = false; S.run = true; S.over = false; S.hits = 0; S.slide = 0; S.invul = 1;
  const p = g.playerRef();
  const out = { misses: [], rows: [], frames: {}, t0: S.s };
  const dt = 1 / 30;
  const grab = new Set(['16.0', '24.0']);
  let t = 0, tick = 0;
  const V3 = T.Vector3;
  while (t < 30 && tick < 2000) {
    S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; }
    g.upd(dt); t += dt; tick++;
    if (tick % 2) continue;
    world.updateMatrixWorld(true);
    const pp = p.position;
    const rc = new T.Raycaster(new V3(pp.x, pp.y + 2.5, pp.z), down, 0, 8);
    const hits = rc.intersectObject(world, true).filter(h => h.object.material === roadMat);
    const hy = hits.length ? hits[0].point.y : null;
    const dy = hy === null ? null : +(hy - (pp.y + 0.03)).toFixed(3);
    const f = g.sample(S.s);
    const cam = window.__dbg.composer.passes[0].camera;
    const camHit = (() => { const rc2 = new T.Raycaster(new V3(cam.position.x, cam.position.y + 1, cam.position.z), down, 0, 40); const h2 = rc2.intersectObject(world, true).filter(h => h.object.material === roadMat); return h2.length ? +h2[0].point.y.toFixed(2) : null; })();
    const row = { t: +t.toFixed(1), s: +S.s.toFixed(1), x: +S.x.toFixed(2), lane: S.lane, hitY: hy === null ? null : +hy.toFixed(2), dy, camOnRoad: camHit !== null };
    if (hy === null || Math.abs(dy) > 0.35) { if (out.misses.length < 25) out.misses.push(row); }
    if (tick % 20 === 0) out.rows.push(row);
    const key = t.toFixed(1);
    if (grab.has(key) && !out.frames[key]) out.frames[key] = shot();
  }
  out.sEnd = +S.s.toFixed(1);
  return out;
});
const dir = '/downloads/shots';
for (const [k, v] of Object.entries(res.frames)) fs.writeFileSync(`${dir}/road-${k}.jpg`, Buffer.from(v.split(',')[1], 'base64'));
delete res.frames;
console.log('bundle=' + build);
console.log('errs=' + JSON.stringify(errs.slice(0, 2)));
console.log('sEnd=' + res.sEnd + ' misses=' + res.misses.length);
console.log('MISSES=' + JSON.stringify(res.misses));
console.log('ROWS=' + JSON.stringify(res.rows.slice(0, 30)));
await pg.close(); await b.disconnect();
