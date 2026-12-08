import puppeteer from 'puppeteer-core';
import fs from 'fs';
const URL = process.argv[2] || ('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now());
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 200000 });
const pg = await b.newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 160)));
await pg.setCacheEnabled(false);
await pg.goto(URL, { waitUntil: 'load', timeout: 60000 });
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel && window.__silhouetteMask, { timeout: 60000, polling: 300 }).catch(() => {});
await new Promise(r => setTimeout(r, 1500));
const res = await pg.evaluate(() => {
  const g = window.__g, S = g.S, Rr = window.__dbg.renderer, comp = window.__dbg.composer, cv = Rr.domElement;
  Rr.setPixelRatio(1); Rr.setSize(412, 915, false); comp.setSize(412, 915);
  const cam = comp.passes[0].camera; cam.aspect = 412 / 915; cam.updateProjectionMatrix();
  const shot = () => { window.__silhouetteMask(); comp.render(); return cv.toDataURL('image/jpeg', 0.95); };
  window.__startLevel(1); S.paused = false; S.run = true; S.over = false; S.invul = 1;
  const V = cam.position.constructor, Q = cam.quaternion.constructor, M4 = cam.matrixWorld.constructor;
  let inst = null;
  for (let t = 0; t < 3000 && !inst; t++) {
    S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; }
    g.upd(1 / 30);
    if (t % 15) continue;
    g.scene.traverse(o => { const m = o.material; if (!inst && o.isInstancedMesh && m && m.emissive && m.emissive.getHexString() === 'ffd24a') inst = o; });
  }
  if (!inst) return { found: false, frames: {} };
  const M = inst.instanceMatrix.array, keepPos = cam.position.clone(), keepQ = cam.quaternion.clone();
  const frames = {}; const meta = [];
  const axis = new V(0, 1, 0);
  for (const idx of [0, 1, 2, 3]) {
    const m4 = new M4().fromArray(M, idx * 16);
    const pos = new V(), q = new Q(), sc = new V(); m4.decompose(pos, q, sc);
    const a = axis.clone().applyQuaternion(q).normalize();
    const toCam = keepPos.clone().sub(pos).normalize();
    const facing = Math.abs(a.dot(toCam));
    const dir = a.dot(toCam) > 0 ? a : a.clone().negate();
    cam.position.copy(pos).addScaledVector(dir, 1.1);
    cam.lookAt(pos); cam.updateMatrixWorld();
    frames['c' + idx] = shot();
    meta.push({ idx, facing: +facing.toFixed(2) });
  }
  cam.position.copy(keepPos); cam.quaternion.copy(keepQ); cam.updateMatrixWorld();
  return { found: true, meta, frames };
});
if (res.frames) for (const [k, v] of Object.entries(res.frames)) fs.writeFileSync(`/downloads/shots/face-${k}.jpg`, Buffer.from(v.split(',')[1], 'base64'));
console.log(JSON.stringify({ found: res.found, meta: res.meta }), 'errs=' + JSON.stringify(errs.slice(0, 2)));
await pg.close(); await b.disconnect();
