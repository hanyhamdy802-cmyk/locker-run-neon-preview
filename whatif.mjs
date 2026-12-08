/* What-if frames: the slide as it ships, versus a runtime override of the same pose (deeper pitch,
   lower hips, mixer slowed). Nothing in the code or the page is changed beyond these frames. */
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const OUT = '/downloads/shots', W = 412, H = 915;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const t0 = Date.now(); const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 600000 });
const pg = (await b.pages()).find(p => p.url().includes('locker-run-neon-preview'));
if (!(await pg.evaluate(() => !!(window.__avatar && window.__avatar.ready)))) { log('not ready'); b.disconnect(); process.exit(2); }

async function shot(file, view, pose) {
  const r = await pg.evaluate((view, pose, W, H) => {
    const S = window.__g.S, g = window.__g, c = window.__dbg.renderer.domElement, cam = window.__dbg.composer.passes[0].camera;
    window.__dbg.renderer.setPixelRatio(1); window.__dbg.renderer.setSize(W, H, true); window.__dbg.composer.setSize(W, H);
    cam.aspect = W / H; cam.updateProjectionMatrix();
    /* start a fresh slide, step it so the pose settles, then apply the what-if override for this frame only */
    S.paused = false; S.invul = 1e9; S.slide = 0; S.slideCd = 0; g.act.down();
    for (let i = 0; i < 10; i++) { S.invul = 1e9; g.upd(1 / 16); }
    if (pose) {
      window.__charLean.rotation.x = pose.pitch; window.__charLean.position.y = pose.drop;
      if (window.__runMode && window.__runMode.mixer) window.__runMode.mixer.timeScale = pose.ts;
    }
    S.paused = true;
    const pl = g.player.position, f = g.sample(S.s);
    const saved = { p: cam.position.clone(), q: cam.quaternion.clone(), up: cam.up.clone(), fov: cam.fov };
    if (view === 'side') { cam.position.copy(pl).addScaledVector(f.R, 3.6).addScaledVector(f.U, 1.15).addScaledVector(f.F, .1); cam.up.set(0, 1, 0); cam.lookAt(pl.x, pl.y + .7, pl.z); cam.fov = 95; cam.updateProjectionMatrix(); }
    window.__silhouetteMask(); window.__composer.render();
    const url = c.toDataURL('image/jpeg', 0.94);
    cam.position.copy(saved.p); cam.quaternion.copy(saved.q); cam.up.copy(saved.up); cam.fov = saved.fov; cam.updateProjectionMatrix();
    if (window.__runMode && window.__runMode.mixer) window.__runMode.mixer.timeScale = 1;
    return { url, slide: +S.slide.toFixed(2), y: +S.y.toFixed(2), s: Math.round(S.s), leanX: +window.__charLean.rotation.x.toFixed(2) };
  }, view, pose, W, H);
  fs.writeFileSync(OUT + '/' + file, Buffer.from(r.url.split(',')[1], 'base64'));
  const { url, ...rest } = r; log('shot', file, view, JSON.stringify(pose || {}), JSON.stringify(rest));
}

await pg.evaluate(() => { if (!window.__g.S.run) window.__startLevel(1); window.__g.S.invul = 1e9; });
await sleep(1200);
await shot('v3-slide-now-play.jpg', 'play', null);
await shot('v3-slide-now-side.jpg', 'side', null);
await shot('v3-slide-proposed-play.jpg', 'play', { pitch: -1.35, drop: -0.72, ts: 0.15 });
await shot('v3-slide-proposed-side.jpg', 'side', { pitch: -1.35, drop: -0.72, ts: 0.15 });
log('done');
b.disconnect(); process.exit(0);
