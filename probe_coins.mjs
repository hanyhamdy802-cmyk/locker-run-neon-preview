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
  const V = cam.position.constructor;
  const coinObjs = () => { const a = []; g.scene.traverse(o => { const m = o.material; if (m && m.emissive && m.emissive.getHexString() === 'ffd24a') a.push(o); }); return a; };
  const out = { frames: {}, log: [] };
  let tick = 0, best = null;
  while (tick++ < 3000) {
    S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; }
    g.upd(1 / 30);
    if (tick % 15) continue;
    const objs = coinObjs();
    if (!objs.length) continue;
    let inst = null, near = 1e9, nearIdx = -1;
    for (const o of objs) {
      if (!o.isInstancedMesh) continue;
      const M = o.instanceMatrix.array;
      for (let i = 0; i < o.count; i++) {
        const w = new V(M[i * 16 + 12], M[i * 16 + 13], M[i * 16 + 14]);
        const d = w.distanceTo(cam.position);
        if (d > 3 && d < near) { near = d; nearIdx = i; inst = o; }
      }
    }
    if (!inst) continue;
    out.log.push({ s: +S.s.toFixed(0), n: inst.count, near: +near.toFixed(1) });
    if (!best || (near > 6 && near < 12 && best.near > 12)) {
      const w = new V(inst.instanceMatrix.array[nearIdx * 16 + 12], inst.instanceMatrix.array[nearIdx * 16 + 13], inst.instanceMatrix.array[nearIdx * 16 + 14]);
      const pr = w.clone().project(cam); best = { near, s: +S.s.toFixed(0), idx: nearIdx, count: inst.count, sx: +(((pr.x * .5 + .5) * 412)).toFixed(0), sy: +(((-pr.y * .5 + .5) * 915)).toFixed(0) };
      out.frames.a = shot();
    }
    if (best && out.log.length > 40) break;
  }
  out.best = best;
  out.log = out.log.slice(0, 25);
  return out;
});
for (const [k, v] of Object.entries(res.frames)) fs.writeFileSync(`/downloads/shots/coinlive-${k}.jpg`, Buffer.from(v.split(',')[1], 'base64'));
console.log(JSON.stringify({ best: res.best, log: res.log.slice(0, 10) }), 'errs=' + JSON.stringify(errs.slice(0, 2)));
await pg.close(); await b.disconnect();
