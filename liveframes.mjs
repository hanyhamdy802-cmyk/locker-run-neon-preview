/* Boot the LIVE Pages build at phone size, verify the stitched character, then capture
   the standing frame, a mid-slide frame (play view + side view) and a gameplay clip.
   Frames come from the composer (silhouette mask + composer.render) at dpr 1, 412x915. */
import puppeteer from 'puppeteer-core';
import fs from 'fs';

const LIVE = 'https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/';
const OUT = '/downloads/shots';
const FD = '/tmp/lrclip';
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(FD, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const t0 = Date.now();
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);

const b = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage',
    '--autoplay-policy=no-user-gesture-required', '--mute-audio']
});
const pg = await b.newPage();
await pg.setViewport({ width: 412, height: 915, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
pg.on('console', m => { const t = m.text(); if (/part|player|error|fail/i.test(t)) log('PAGE:', t.slice(0, 180)); });
pg.on('pageerror', e => log('PAGEERR:', String(e).slice(0, 200)));

log('goto', LIVE);
await pg.goto(LIVE, { waitUntil: 'load', timeout: 120000 });
log('loaded, waiting for the character');
await pg.waitForFunction(() => (window.__avatar && window.__avatar.ready) || window.__playerPartsErr, { timeout: 300000, polling: 1000 });
const info = await pg.evaluate(() => ({
  parts: window.__playerParts || null, partsErr: window.__playerPartsErr || null,
  clips: (window.__runMode && window.__runMode.clips) || null, clip: (window.__runMode && window.__runMode.clip) || null,
  avatarReady: !!(window.__avatar && window.__avatar.ready), avatar: window.__avatar || null,
  stockRider: !!window.__stockRider, neonRunner: !!window.__neonRunner
}));
log('INFO', JSON.stringify(info));

/* one composed frame; view = null (play camera) | 'front' | 'side' */
async function grab(file, view) {
  const r = await pg.evaluate((view) => {
    const c = window.__dbg.renderer.domElement, cam = window.__dbg.composer.passes[0].camera;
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
    if (saved) { cam.position.copy(saved.p); cam.quaternion.copy(saved.q); cam.up.copy(saved.up); cam.fov = saved.fov; cam.updateProjectionMatrix(); }
    return { url, slide: +S.slide.toFixed(3), y: +S.y.toFixed(3), speed: +S.speed.toFixed(2), s: Math.round(S.s), over: !!S.over, fps: S.fps || null, lane: S.lane };
  }, view);
  fs.writeFileSync(OUT + '/' + file, Buffer.from(r.url.split(',')[1], 'base64'));
  log('shot', file, JSON.stringify({ slide: r.slide, y: r.y, speed: r.speed, s: r.s, over: r.over, fps: r.fps, lane: r.lane }));
  return r;
}

await pg.bringToFront();
log('startLevel(1)');
await pg.evaluate(() => window.__startLevel(1));
await sleep(1800);
await grab('live-stand-behind.jpg', null);
await grab('live-stand-front.jpg', 'front');

/* mid-slide: side view first (decisive for face up / face down), then the play view */
await pg.evaluate(() => window.__g.act.down());
await sleep(200);
await grab('live-slide-side.jpg', 'side');
await sleep(900);
await pg.evaluate(() => window.__g.act.down());
await sleep(200);
await grab('live-slide-behind.jpg', null);

/* gameplay clip: keep him alive so the clip shows the moves (invul only skips the hit test, no visual change) */
const cdp = await pg.createCDPSession();
await pg.evaluate(() => { window.__g.S.invul = 1e9; });
const frames = [];
const ct0 = Date.now();
cdp.on('Page.screencastFrame', async f => {
  frames.push({ t: Date.now() - ct0, d: f.data });
  try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) { }
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 82, everyNthFrame: 1, maxWidth: 412, maxHeight: 915 });
const key = async (k, hold = 60) => { await pg.keyboard.down(k); await sleep(hold); await pg.keyboard.up(k); log('key', k); };
await sleep(2000);
await key('a'); await sleep(900);
await key('d'); await sleep(900);
await key('d'); await sleep(600);
await key('w'); await sleep(1500);
await key('s'); await sleep(1100);
await key('a'); await sleep(800);
await key('w'); await sleep(1300);
await key('s'); await sleep(900);
await key('d'); await sleep(1200);
const clipState = await pg.evaluate(() => ({ s: Math.round(window.__g.S.s), over: !!window.__g.S.over, hits: window.__g.S.hits || 0, fps: window.__g.S.fps || null, frames: window.__loopFrames }));
await cdp.send('Page.stopScreencast');
log('clip captured', JSON.stringify({ frames: frames.length, ms: Date.now() - ct0, ...clipState }));
await b.close();

/* write the clip */
let list = '';
frames.forEach((f, i) => {
  const n = String(i).padStart(4, '0');
  fs.writeFileSync(`${FD}/f${n}.jpg`, Buffer.from(f.d, 'base64'));
  const dur = i + 1 < frames.length ? Math.max(.02, (frames[i + 1].t - f.t) / 1000) : .1;
  list += `file 'f${n}.jpg'\nduration ${dur.toFixed(3)}\n`;
});
fs.writeFileSync(FD + '/list.txt', list + `file 'f${String(frames.length - 1).padStart(4, '0')}.jpg'\n`);
log('frames written', frames.length);
console.log('DONE');
process.exit(0);
