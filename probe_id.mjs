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
  let tick = 0; while (S.s < 179 && tick++ < 4000) { S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; } g.upd(1 / 30); }
  const out = { s: +S.s.toFixed(1), frames: {}, lists: {} };
  out.frames.base = shot();
  // classify everything that projects near the ring on screen (x ~110/412, y ~440/915)
  const V = cam.position.constructor;
  const hits = [];
  g.scene.traverse(o => {
    if (!o.isMesh && !o.isInstancedMesh) return;
    if (o.isInstancedMesh) {
      const M = o.instanceMatrix.array;
      for (let i = 0; i < o.count; i++) {
        const p = new V(M[i * 16 + 12], M[i * 16 + 13], M[i * 16 + 14]).project(cam);
        const sx = (p.x * .5 + .5) * 412, sy = (-p.y * .5 + .5) * 915;
        if (Math.abs(sx - 110) < 26 && Math.abs(sy - 440) < 26) hits.push({ kind: 'inst', mat: o.material.type, emis: o.material.emissive ? o.material.emissive.getHexString() : '-', sx: +sx.toFixed(0), sy: +sy.toFixed(0) });
      }
    } else {
      const p = o.getWorldPosition(new V()).project(cam);
      const sx = (p.x * .5 + .5) * 412, sy = (-p.y * .5 + .5) * 915;
      if (Math.abs(sx - 110) < 26 && Math.abs(sy - 440) < 26) hits.push({ kind: 'mesh', mat: o.material.type, emis: o.material.emissive ? o.material.emissive.getHexString() : '-', sx: +sx.toFixed(0), sy: +sy.toFixed(0) });
    }
  });
  out.hits = hits.slice(0, 12);
  // hide every coin-material object, reshoot
  const hidden = [];
  g.scene.traverse(o => { const m = o.material; if (m && m.emissive && m.emissive.getHexString() === 'fff0c0') { hidden.push(o.type + (o.count || '')); o.visible = false; } });
  out.lists.coinObjs = hidden.slice(0, 10);
  out.frames.noCoin = shot();
  g.scene.traverse(o => { const m = o.material; if (m && m.emissive && m.emissive.getHexString() === 'fff0c0') o.visible = true; });
  return out;
});
for (const [k, v] of Object.entries(res.frames)) fs.writeFileSync(`/downloads/shots/id-${k}.jpg`, Buffer.from(v.split(',')[1], 'base64'));
console.log(JSON.stringify({ s: res.s, hits: res.hits, coinObjs: res.lists.coinObjs }), 'errs=' + JSON.stringify(errs.slice(0, 2)));
await pg.close(); await b.disconnect();
