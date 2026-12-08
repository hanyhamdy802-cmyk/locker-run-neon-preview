/* Gameplay clip from the LIVE page, captured deterministically: the world is stepped 1/16 s at a
   time inside one evaluate (paused between steps so the rAF loop cannot add motion), each step is
   composed (silhouette mask + composer) and read back as JPEG. Rendered at 206x457 with the phone
   framing and upscaled later, because a full 412x915 composed frame takes seconds under swiftshader. */
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const FD = '/tmp/lrclip';
fs.mkdirSync(FD, { recursive: true });
const t0 = Date.now();
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
const CHUNK = Number(process.env.CHUNK || 48), START = Number(process.env.START || 0), N = Number(process.env.N || 96);
const RW = Number(process.env.RW || 206), RH = Number(process.env.RH || 457);

const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 600000 });
const pg = (await b.pages()).find(p => p.url().includes('locker-run-neon-preview'));
const ready = await pg.evaluate(() => !!(window.__avatar && window.__avatar.ready));
log('ready', ready, JSON.stringify(await pg.evaluate(() => window.__playerParts)));
if (!ready) { b.disconnect(); process.exit(2); }

await pg.evaluate((RW, RH, START) => {
  const S = window.__g.S;
  if (START === 0) window.__startLevel(1);
  S.invul = 1e9;
  window.__outlineOn = true; window.__dbg.bloomPass.enabled = true;
  window.__dbg.renderer.setPixelRatio(1);
  window.__dbg.renderer.setSize(RW, RH, false);
  window.__dbg.composer.setSize(RW, RH);
  window.__dbg.composer.passes[0].camera.aspect = 412 / 915;
  window.__dbg.composer.passes[0].camera.updateProjectionMatrix();
  S.paused = true;
}, RW, RH, START);
log('armed, capturing', CHUNK, 'frames from', START);

const res = await pg.evaluate((START, CHUNK, N, RW, RH) => {
  const S = window.__g.S, g = window.__g, c = window.__dbg.renderer.domElement, dt = 1 / 16;
  const out = []; const marks = [];
  const t = [];
  for (let i = START; i < Math.min(N, START + CHUNK); i++) {
    const T = i / 16;
    S.paused = false;
    if (i === 19) g.act.right();
    if (i === 35) g.act.left();
    if (i === 48) g.act.jump();
    if (i === 64) g.act.down();
    if (i === 80) g.act.right();
    S.invul = 1e9;
    const a = performance.now();
    g.upd(dt);
    S.paused = true;
    window.__silhouetteMask(); window.__composer.render();
    const url = c.toDataURL('image/jpeg', 0.86);
    t.push(Math.round(performance.now() - a));
    out.push(url.split(',')[1]);
    marks.push({ i, s: Math.round(S.s), slide: +S.slide.toFixed(2), y: +S.y.toFixed(2), lane: S.lane });
  }
  return { out, marks, t };
}, START, CHUNK, N, RW, RH);
log('captured', res.out.length, 'frames; ms/frame', JSON.stringify(res.t.slice(0, 8)), 'total', res.t.reduce((a, b) => a + b, 0));
res.out.forEach((d, k) => fs.writeFileSync(`${FD}/c${String(START + k).padStart(4, '0')}.jpg`, Buffer.from(d, 'base64')));
log('marks', JSON.stringify(res.marks.filter((m, k) => k % 8 === 0 || m.slide > 0 || m.y > 0)));
log('lanes', JSON.stringify(res.marks.map(m => m.lane).join('')));
b.disconnect();
process.exit(0);
