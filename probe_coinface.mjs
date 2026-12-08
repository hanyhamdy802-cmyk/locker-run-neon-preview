import puppeteer from 'puppeteer-core';
import fs from 'fs';
const URL = process.argv[2] || ('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now());
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 200000 });
const pg = await b.newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 200)));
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
  for (let k = 0; k < 90; k++) g.upd(1 / 30);
  const list = [];
  g.scene.traverse(o => { if (o.isInstancedMesh) list.push({ o, n: o.count, hasEmisMap: !!(o.material && o.material.emissiveMap), mat: o.material && o.material.type }); });
  const info = { instanced: list.map(x => x.n + ':' + x.mat + ':' + (x.hasEmisMap ? 'emis' : '-')).slice(0, 20) };
  const pick = list.find(x => x.hasEmisMap);
  if (!pick) return { info, frames: {} };
  const M = pick.o.instanceMatrix.array;
  const keepPos = cam.position.clone(), keepQ = cam.quaternion.clone();
  const frames = {};
  for (const [tag, dist] of [['near', 1.7], ['mid', 4.0]]) {
    const px = M[12], py = M[13], pz = M[14];
    const target = keepPos.clone().set(px, py, pz);
    const dir = keepPos.clone().sub(target).normalize();
    cam.position.copy(target).addScaledVector(dir, dist);
    cam.lookAt(target); cam.updateMatrixWorld();
    frames[tag] = shot();
  }
  cam.position.copy(keepPos); cam.quaternion.copy(keepQ); cam.updateMatrixWorld();
  return { info, frames };
});
if (res.frames) for (const [k, v] of Object.entries(res.frames)) fs.writeFileSync(`/downloads/shots/cf-${k}.jpg`, Buffer.from(v.split(',')[1], 'base64'));
console.log(JSON.stringify(res.info), 'frames=' + Object.keys(res.frames || {}).join(','), 'errs=' + JSON.stringify(errs.slice(0, 2)));
await pg.close(); await b.disconnect();
