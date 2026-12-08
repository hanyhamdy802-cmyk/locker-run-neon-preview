/* Connect to the running headless chrome (LIVE Pages build). Shrink the render target while the
   47 parts download (the swiftshader loop starves the fetches at full size), then restore phone
   size and capture the standing + mid-slide frames from the composer at 412x915, dpr 1. */
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const OUT = '/downloads/shots';
const W = 412, H = 915;
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const t0 = Date.now();
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);

const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null });
const pg = (await b.pages()).find(p => p.url().includes('locker-run-neon-preview'));
if (!pg) { console.log('NO PAGE'); process.exit(1); }
log('page', pg.url());

await pg.evaluate(() => {
  window.__outlineOn = false;
  if (window.__dbg && window.__dbg.bloomPass) window.__dbg.bloomPass.enabled = false;
  if (window.__dbg) { window.__dbg.renderer.setSize(8, 8); window.__dbg.composer.setSize(8, 8); }
  if (!(window.__g && window.__g.S.run)) window.__startLevel(1);
});
log('shrank render target, waiting for the character');
let ok = true;
try { await pg.waitForFunction(() => (window.__avatar && window.__avatar.ready) || window.__playerPartsErr || (window.__avatar && window.__avatar.err), { timeout: 70000, polling: 500 }); }
catch (e) { ok = false; }
const st = await pg.evaluate(() => ({ parts: window.__playerParts || null, perr: window.__playerPartsErr || null, av: window.__avatar || null, loop: window.__loopFrames || 0, fetched: performance.getEntriesByType('resource').filter(e => /part-\d+\.bin/.test(e.name)).length }));
log('STATE', JSON.stringify(st));
if (!ok || !st.av || !st.av.ready) { log('NOT READY'); b.disconnect(); process.exit(2); }

async function grab(file, view) {
  const r = await pg.evaluate((view, W, H) => {
    const c = window.__dbg.renderer.domElement, cam = window.__dbg.composer.passes[0].camera;
    window.__dbg.renderer.setPixelRatio(1); window.__dbg.renderer.setSize(W, H, true); window.__dbg.composer.setSize(W, H);
    cam.aspect = W / H; cam.updateProjectionMatrix();
    const S = window.__g.S, pl = window.__g.player.position;
    let saved = null;
    if (view) {
      const f = window.__g.sample(S.s);
      saved = { p: cam.position.clone(), q: cam.quaternion.clone(), up: cam.up.clone(), fov: cam.fov };
      if (view === 'side') cam.position.copy(pl).addScaledVector(f.R, 3.1).addScaledVector(f.U, 1.05).addScaledVector(f.F, .2);
      else cam.position.copy(pl).addScaledVector(f.F, 3.0).addScaledVector(f.R, 1.5).addScaledVector(f.U, 1.25);
      cam.up.set(0, 1, 0); cam.lookAt(pl.x, pl.y + .85, pl.z); cam.updateProjectionMatrix();
    }
    window.__silhouetteMask(); window.__composer.render();
    const url = c.toDataURL('image/jpeg', 0.94);
    if (saved) { cam.position.copy(saved.p); cam.quaternion.copy(saved.q); cam.up.copy(saved.up); cam.fov = saved.fov; cam.aspect = W / H; cam.updateProjectionMatrix(); }
    return { url, slide: +S.slide.toFixed(3), y: +S.y.toFixed(3), speed: +S.speed.toFixed(2), s: Math.round(S.s), over: !!S.over, lane: S.lane, w: c.width, h: c.height };
  }, view, W, H);
  fs.writeFileSync(OUT + '/' + file, Buffer.from(r.url.split(',')[1], 'base64'));
  const { url, ...rest } = r;
  log('shot', file, JSON.stringify(rest));
  return rest;
}

await pg.evaluate(() => { window.__outlineOn = true; window.__dbg.bloomPass.enabled = true; });
await sleep(2000);
log('clips', JSON.stringify(await pg.evaluate(() => ({ clips: (window.__runMode && window.__runMode.clips) || null, clip: (window.__runMode && window.__runMode.clip) || null, parts: window.__playerParts }))));
await grab('live-stand-behind.jpg', null);
await grab('live-stand-front.jpg', 'front');
await pg.evaluate(() => window.__g.act.down());
await sleep(200);
await grab('live-slide-side.jpg', 'side');
await sleep(1000);
await pg.evaluate(() => window.__g.act.down());
await sleep(200);
await grab('live-slide-behind.jpg', null);
await sleep(1000);
await pg.evaluate(() => window.__g.act.down());
await sleep(330);
await grab('live-slide-side2.jpg', 'side');
log('done');
b.disconnect();
process.exit(0);
