/* Pose tuning on the freshly built dist (the character parts are proxied from the live site so the
   real model is used). Captures the play camera for a small grid of slide pitch/drop values and
   reports the rider's world-space bone extent so nothing is left clipping the road. */
import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve('dist'), PORT = 6993, W = 412, H = 915, OUT = '/downloads/shots';
const LIVE = 'https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/';
const M = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.json': 'application/json' };
const srv = http.createServer(async (q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u.startsWith('/models/player-parts')) {
    try { const res = await fetch(LIVE.replace(/\/$/, '') + u); const b = Buffer.from(await res.arrayBuffer());
      r.writeHead(res.status, { 'Content-Type': u.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); return r.end(b); }
    catch (e) { r.writeHead(502); return r.end('x'); }
  }
  let p = path.join(ROOT, u); if (p.endsWith('/')) p += 'index.html';
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end('x'); }
  r.writeHead(200, { 'Content-Type': M[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
}).listen(PORT);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const t0 = Date.now(); const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);

const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 600000 });
const pg = await b.newPage();
await pg.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
await pg.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load', timeout: 60000 });
await pg.evaluate(() => { window.__outlineOn = false; if (window.__dbg) { window.__dbg.bloomPass.enabled = false; window.__dbg.renderer.setSize(8, 8); window.__dbg.composer.setSize(8, 8); } window.__startLevel(1); });
log('booted, waiting for the character');
await pg.waitForFunction(() => (window.__avatar && window.__avatar.ready) || window.__playerPartsErr, { timeout: 90000, polling: 500 });
log('parts', JSON.stringify(await pg.evaluate(() => window.__playerParts)));
await pg.evaluate(() => { window.__outlineOn = true; window.__dbg.bloomPass.enabled = true; });

async function shot(file, pose) {
  const r = await pg.evaluate((pose, W, H) => {
    const S = window.__g.S, g = window.__g, c = window.__dbg.renderer.domElement;
    window.__dbg.renderer.setPixelRatio(1); window.__dbg.renderer.setSize(W, H, true); window.__dbg.composer.setSize(W, H);
    window.__dbg.composer.passes[0].camera.aspect = W / H; window.__dbg.composer.passes[0].camera.updateProjectionMatrix();
    window.__slideTune = pose;
    S.paused = false; S.invul = 1e9; S.slide = 0; S.slideCd = 0; g.act.down();
    for (let i = 0; i < 12; i++) { S.invul = 1e9; S.slide = Math.max(S.slide, .45); g.upd(1 / 16); }
    S.paused = true;
    window.__silhouetteMask(); window.__composer.render();
    const url = c.toDataURL('image/jpeg', 0.93);
    /* rider extent in world space, relative to the road under him */
    const v = new window.__THREE.Vector3(); let lo = 1e9, hi = -1e9;
    window.__avatarModel.traverse(o => { if (o.isBone) { o.getWorldPosition(v); if (v.y < lo) lo = v.y; if (v.y > hi) hi = v.y; } });
    const road = g.player.position.y;
    return { url, slide: +S.slide.toFixed(2), lo: +(lo - road).toFixed(3), hi: +(hi - road).toFixed(3), pose: window.__slidePose || null };
  }, pose, W, H);
  fs.writeFileSync(OUT + '/' + file, Buffer.from(r.url.split(',')[1], 'base64'));
  const { url, ...rest } = r; log('shot', file, JSON.stringify(rest));
}

for (const [pitch, drop] of [[-1.42,-0.40],[-1.62,-0.40],[-1.62,-0.22],[-1.78,-0.30]]) await shot(`tune2-p${pitch}-d${drop}.jpg`, { pitch, drop, clipT: 0.34 });
log('done');
srv.close(); b.disconnect(); process.exit(0);
