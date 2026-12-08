/* Pose tuning v2: settle the camera by advancing the run, then force the settled slide pose for the
   capture (the lerp is frame-rate dependent, so the pose is applied directly rather than stepped). */
import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve('dist'), PORT = 6994, W = 412, H = 915, OUT = '/downloads/shots';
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
await pg.waitForFunction(() => (window.__avatar && window.__avatar.ready) || window.__playerPartsErr, { timeout: 90000, polling: 500 });
log('ready', JSON.stringify(await pg.evaluate(() => window.__playerParts)));
await pg.evaluate(() => { window.__g.advance(41); });
await sleep(2500);                        /* camera settles while the loop runs small */
log('settled', JSON.stringify(await pg.evaluate(() => ({ s: Math.round(window.__g.S.s), cam: window.__g.camera.position.toArray().map(n => +n.toFixed(2)), pl: window.__g.player.position.toArray().map(n => +n.toFixed(2)) }))));

async function shot(file, pose, view) {
  const r = await pg.evaluate((pose, view, W, H) => {
    const S = window.__g.S, g = window.__g, c = window.__dbg.renderer.domElement, cam = window.__dbg.composer.passes[0].camera;
    window.__dbg.renderer.setPixelRatio(1); window.__dbg.renderer.setSize(W, H, true); window.__dbg.composer.setSize(W, H);
    cam.aspect = W / H; cam.updateProjectionMatrix();
    window.__slideTune = pose;
    S.invul = 1e9; S.slide = .5;
    if (window.__runMode && window.__runMode.mixer) { window.__runMode.mixer.setTime(pose.clipT); window.__runMode.mixer.update(0); }
    const CL = window.__charLean || (window.__rider && window.__rider.charLean); CL.rotation.x = pose.pitch; CL.position.y = pose.drop;
    S.paused = true;
    const pl = g.player.position, f = g.sample(S.s), saved = { p: cam.position.clone(), q: cam.quaternion.clone(), up: cam.up.clone(), fov: cam.fov };
    if (view === 'side') { cam.position.copy(pl).addScaledVector(f.R, 3.6).addScaledVector(f.U, 1.15).addScaledVector(f.F, .1); cam.up.set(0, 1, 0); cam.lookAt(pl.x, pl.y + .7, pl.z); cam.fov = 95; cam.updateProjectionMatrix(); }
    window.__silhouetteMask(); window.__composer.render();
    const url = c.toDataURL('image/jpeg', 0.93);
    cam.position.copy(saved.p); cam.quaternion.copy(saved.q); cam.up.copy(saved.up); cam.fov = saved.fov; cam.updateProjectionMatrix();
    const v = new window.__THREE.Vector3(); let lo = 1e9, hi = -1e9;
    window.__avatarModel.traverse(o => { if (o.isBone) { o.getWorldPosition(v); if (v.y < lo) lo = v.y; if (v.y > hi) hi = v.y; } });
    return { url, lo: +lo.toFixed(2), hi: +hi.toFixed(2), plY: +pl.y.toFixed(2), camY: +cam.position.y.toFixed(2) };
  }, pose, view, W, H);
  fs.writeFileSync(OUT + '/' + file, Buffer.from(r.url.split(',')[1], 'base64'));
  const { url, ...rest } = r; log('shot', file, view, JSON.stringify(pose), JSON.stringify(rest));
}

await shot('t3-p-1.42-d-0.40.jpg', { pitch: -1.42, drop: -.40, clipT: .34 }, 'play');
await shot('t3-p-1.62-d-0.22.jpg', { pitch: -1.62, drop: -.22, clipT: .34 }, 'play');
await shot('t3-p-1.62-d-0.45.jpg', { pitch: -1.62, drop: -.45, clipT: .34 }, 'play');
await shot('t3-p-1.62-d-0.22-side.jpg', { pitch: -1.62, drop: -.22, clipT: .34 }, 'side');
log('done');
srv.close(); b.disconnect(); process.exit(0);
