import { open } from './lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 1, mobile: true, touch: true, notest: true });
await p.waitForFunction(() => window.__g, { timeout: 180000 });
await p.evaluate(() => { const of = window.fetch; window.fetch = (u, o) => (String(u).includes('.glb') ? new Promise(r => setTimeout(() => r(of(u, o)), 12000)) : of(u, o)); });
await p.click('#go');
await p.waitForFunction(() => window.__g.S && window.__g.S.run, { timeout: 180000 });
await p.waitForFunction(() => { const g = __g; return g && g.camera.position.distanceTo(g.player.position) > 7.5; }, { timeout: 60000 });
await new Promise(r => setTimeout(r, 300));
/* pause: the loop stops advancing, so two reads inside one JS task are the same instant */
await p.evaluate(() => { const b2 = document.getElementById('pbtn'); if (b2) b2.click(); });
await new Promise(r => setTimeout(r, 400));
const measure = () => {
  const g = __g, R = g.rider, T = g.THREE;
  const cv = document.createElement('canvas'); cv.width = innerWidth; cv.height = innerHeight; const c2 = cv.getContext('2d', { willReadFrequently: true });
  const grab = () => { g.render(); c2.drawImage(g.renderer.domElement, 0, 0, innerWidth, innerHeight); return c2.getImageData(0, 0, cv.width, cv.height).data; };
  const bbox = (a, b2) => { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) { const i = (y * cv.width + x) * 4;
      if (Math.abs(a[i] - b2[i]) + Math.abs(a[i + 1] - b2[i + 1]) + Math.abs(a[i + 2] - b2[i + 2]) > 18) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; } }
    return x1 < 0 ? null : { x0, y0, x1, y1, h: y1 - y0 + 1 }; };
  const on = grab();
  const lean = R.lean(); const riderRoot = R.body.visible ? R.body : lean;
  const wasVisible = riderRoot.visible; riderRoot.visible = false; const off = grab(); riderRoot.visible = wasVisible;
  const riderBox = bbox(on, off);
  R.deck.forEach(d => d.visible = false); const deckOff = grab(); R.deck.forEach(d => d.visible = true);
  const deckBox = bbox(on, deckOff);
  const dist = g.camera.position.distanceTo(g.player.position), fov = g.camera.fov;
  const mPerPx = (2 * dist * Math.tan(fov * Math.PI / 360)) / cv.height;
  return { avatarReady: !!(window.__avatar && window.__avatar.ready), which: R.body.visible ? 'fallback' : 'model', dist: +dist.toFixed(2), fov: +fov.toFixed(1), mPerPx: +mPerPx.toFixed(4),
    rider: riderBox, deck: deckBox,
    riderH_m: riderBox ? +(riderBox.h * mPerPx).toFixed(3) : null, riderFrac: riderBox ? +(riderBox.h / cv.height).toFixed(3) : null,
    deckTopRow: deckBox ? deckBox.y0 : null, feetRow: riderBox ? riderBox.y1 : null,
    feetAboveDeck_m: (riderBox && deckBox) ? +((deckBox.y0 - riderBox.y1) * mPerPx).toFixed(3) : null };
};
const A = await p.evaluate(measure);
console.log('A', JSON.stringify(A));
try { await p.waitForFunction(() => window.__avatar && window.__avatar.ready, { timeout: 90000 }); } catch { }
await new Promise(r => setTimeout(r, 1500));
await p.evaluate(() => { const b2 = document.getElementById('pbtn'); if (b2) b2.click(); });
await new Promise(r => setTimeout(r, 300));
const B = await p.evaluate(measure);
console.log('B', JSON.stringify(B));
await p.screenshot({ path: '/downloads/rf_after_model.png', type: 'jpeg', quality: 92 });
await b.close();
