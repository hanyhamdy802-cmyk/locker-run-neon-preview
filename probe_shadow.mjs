import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 200000 });
const pg = await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 40000 });
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel && window.__silhouetteMask, { timeout: 40000, polling: 200 });
const res = await pg.evaluate(() => {
  const g = window.__g, S = g.S, comp = window.__dbg.composer, Rr = window.__dbg.renderer, cv = Rr.domElement;
  Rr.setPixelRatio(1); Rr.setSize(412, 915, false); comp.setSize(412, 915);
  const cam = comp.passes[0].camera; cam.aspect = 412/915; cam.updateProjectionMatrix();
  window.__startLevel(1); S.paused = false; S.run = true; S.over = false; S.invul = 1; S.lane = 0; S.x = 0;
  let t = 0; while (t++ < 3000 && S.s < 330) { S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; } g.upd(1/30); }
  const out = { s: +S.s.toFixed(0), shadowEnabled: Rr.shadowMap.enabled, keys: Object.keys(g).filter(k => /play|rider|char|hero/i.test(k)), casters: 0, lights: [] };
  g.scene.traverse(o => { if (o.isMesh && o.castShadow) out.casters++; if (o.isLight) out.lights.push({ t: o.type, cast: !!o.castShadow, p: o.position.toArray().map(v => +v.toFixed(1)), map: o.shadow && o.shadow.mapSize ? o.shadow.mapSize.width : null, cam: o.shadow && o.shadow.camera ? [o.shadow.camera.left, o.shadow.camera.right, o.shadow.camera.top, o.shadow.camera.bottom] : null }); });
  const band = () => { window.__silhouetteMask(); comp.render(); const c = document.createElement('canvas'); c.width = 412; c.height = 915; c.getContext('2d').drawImage(cv, 0, 0);
    const d = c.getContext('2d').getImageData(150, 700, 110, 210).data; let s = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { s += Math.max(d[i], d[i+1], d[i+2]); n++; } return { v: +(s/n).toFixed(2), img: c.toDataURL('image/jpeg', 0.9) }; };
  const f = {}; let r = band(); out.base = r.v; f.base = r.img;
  g.scene.traverse(o => { if (o.isMesh) { o.userData._cs = o.castShadow; o.castShadow = false; } });
  r = band(); out.noShadow = r.v; f.noshadow = r.img;
  g.scene.traverse(o => { if (o.isMesh && o.userData._cs !== undefined) o.castShadow = o.userData._cs; });
  return { out, f };
});
fs.writeFileSync('/downloads/shots/sh-base.jpg', Buffer.from(res.f.base.split(',')[1], 'base64'));
fs.writeFileSync('/downloads/shots/sh-none.jpg', Buffer.from(res.f.noshadow.split(',')[1], 'base64'));
console.log(JSON.stringify(res.out));
await pg.close(); await b.disconnect();
