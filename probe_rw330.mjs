import puppeteer from 'puppeteer-core';
import fs from 'fs';
const src = fs.readFileSync('/downloads/lr-work/public/assets/road-wet.js', 'utf8');
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 200000 });
const pg = await b.newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 160)));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now(), { waitUntil: 'load', timeout: 45000 });
await pg.waitForFunction(() => window.__g && window.__startLevel && window.__silhouetteMask, { timeout: 45000, polling: 300 }).catch(()=>{});
await new Promise(r => setTimeout(r, 1500));
const res = await pg.evaluate(() => {
  const g = window.__g, S = g.S, Rr = window.__dbg.renderer, comp = window.__dbg.composer, cv = Rr.domElement;
  Rr.setPixelRatio(1); Rr.setSize(412, 915, false); comp.setSize(412, 915);
  comp.passes[0].camera.aspect = 412/915; comp.passes[0].camera.updateProjectionMatrix();
  const road = () => { const c = document.createElement('canvas'); c.width = 412; c.height = 915; c.getContext('2d').drawImage(cv, 0, 0);
    const d = c.getContext('2d').getImageData(40, 500, 330, 400).data; let s = 0, n = 0, lit = 0, mx = 0;
    for (let i = 0; i < d.length; i += 4) { const v = Math.max(d[i], d[i+1], d[i+2]); s += v; n++; if (v > 10) lit++; if (v > mx) mx = v; }
    return { mean: +(s/n).toFixed(2), litPct: +(100*lit/n).toFixed(1), max: mx }; };
  const shot = () => { window.__silhouetteMask(); comp.render(); return road(); };
  window.__startLevel(1); S.paused = false; S.run = true; S.over = false; S.invul = 1;
  let t = 0; while (t++ < 6000 && S.s < 330) { S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; } g.upd(1/30); }
  const out = { s: +S.s.toFixed(0), api: !!window.LOCKER_ROADWET };
  out.withModule = shot();
  // how many streaks, how much alpha, and how far away
  const R = window.LOCKER_ROADWET || {};
  out.stats = R.stats || null;
  const scene = g.scene; let found = 0, sumA = 0, rows = [];
  scene.traverse(o => { if (!o.isMesh || !o.material) return; const m = o.material;
    if (!m.map || !m.transparent || !(m.opacity > 0.15)) return;
    if (!o.geometry || !o.geometry.attributes || !o.geometry.attributes.aAlpha) return;
    const a = o.geometry.attributes.aAlpha.array; let sum = 0, cnt = 0;
    for (let i = 0; i < a.length; i++) { sum += a[i]; if (a[i] > 0.02) cnt++; }
    if (sum > 0) { found++; sumA += sum; rows.push({ n: o.name || o.type, verts: a.length, live: cnt, sumA: +sum.toFixed(2), op: m.opacity, vis: o.visible }); } });
  out.streakMeshes = found; out.sumAlpha = +sumA.toFixed(2); out.detail = rows.slice(0, 6);
  if (R.install) { R.install(); out.installed = shot(); out.statsAfter = R.stats || null; }
  else { out.installed = null; }
  return out;
});
console.log(JSON.stringify(res), 'errs=' + JSON.stringify(errs.slice(0,2)));
await pg.close(); await b.disconnect();
