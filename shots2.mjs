/* Second pass on the live page: wider side views of the slide (a phone frame is narrow, so the
   side camera needs a wider fov to fit a body lying down) plus a true front view. */
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const OUT = '/downloads/shots';
const W = 412, H = 915;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const t0 = Date.now();
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);

const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null });
const pg = (await b.pages()).find(p => p.url().includes('locker-run-neon-preview'));
const ready = await pg.evaluate(() => !!(window.__avatar && window.__avatar.ready));
log('ready', ready, JSON.stringify(await pg.evaluate(() => window.__playerParts)));
if (!ready) { b.disconnect(); process.exit(2); }

async function grab(file, view, fov) {
  const r = await pg.evaluate((view, fov, W, H) => {
    const c = window.__dbg.renderer.domElement, cam = window.__dbg.composer.passes[0].camera;
    window.__dbg.renderer.setPixelRatio(1); window.__dbg.renderer.setSize(W, H, true); window.__dbg.composer.setSize(W, H);
    cam.aspect = W / H; cam.updateProjectionMatrix();
    const S = window.__g.S, pl = window.__g.player.position;
    const f = window.__g.sample(S.s);
    const saved = { p: cam.position.clone(), q: cam.quaternion.clone(), up: cam.up.clone(), fov: cam.fov };
    if (view !== 'play') {
      if (view === 'side') cam.position.copy(pl).addScaledVector(f.R, 3.6).addScaledVector(f.U, 1.15).addScaledVector(f.F, .1);
      if (view === 'sideL') cam.position.copy(pl).addScaledVector(f.R, -3.6).addScaledVector(f.U, 1.15).addScaledVector(f.F, .1);
      if (view === 'front') cam.position.copy(pl).addScaledVector(f.F, -3.4).addScaledVector(f.R, 1.2).addScaledVector(f.U, 1.3);
      if (view === 'behind') cam.position.copy(pl).addScaledVector(f.F, 3.4).addScaledVector(f.R, 1.2).addScaledVector(f.U, 1.3);
      cam.up.set(0, 1, 0); cam.lookAt(pl.x, pl.y + .7, pl.z);
      if (fov) cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    window.__silhouetteMask(); window.__composer.render();
    const url = c.toDataURL('image/jpeg', 0.94);
    cam.position.copy(saved.p); cam.quaternion.copy(saved.q); cam.up.copy(saved.up); cam.fov = saved.fov; cam.aspect = W / H; cam.updateProjectionMatrix();
    return { url, slide: +S.slide.toFixed(3), y: +S.y.toFixed(3), s: Math.round(S.s), w: c.width, h: c.height };
  }, view, fov, W, H);
  fs.writeFileSync(OUT + '/' + file, Buffer.from(r.url.split(',')[1], 'base64'));
  const { url, ...rest } = r;
  log('shot', file, view, JSON.stringify(rest));
}

const slide = async (wait = 220) => { await pg.evaluate(() => window.__g.act.down()); await sleep(wait); };

await pg.evaluate(() => { if (!window.__g.S.run) window.__startLevel(1); });
await sleep(1500);
await grab('v2-upright-side.jpg', 'side', 95);
await grab('v2-upright-front.jpg', 'front', null);
await slide();
await grab('v2-slide-side-wide.jpg', 'side', 95);
await sleep(1000); await slide();
await grab('v2-slide-sideL-wide.jpg', 'sideL', 95);
await sleep(1000); await slide();
await grab('v2-slide-front.jpg', 'front', null);
await sleep(1000); await slide();
await grab('v2-slide-play.jpg', 'play', null);
log('done');
b.disconnect();
process.exit(0);
