import { open } from './lib.mjs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.waitForFunction(() => window.__avatar, { timeout: 120000 });
const setup = () => { const g = __g, S = g.S; g.startRun(7, 240); S.run = true; for (let i = 0; i < 40; i++) { S.invul = 9999; g.upd(1 / 60); } g.render(); };
const lum = () => {
  const g = __g, T = g.THREE; g.render();
  const pv = g.player.position.clone(); const proj = pv.clone().project(g.camera);
  const sx = (proj.x + 1) / 2 * innerWidth, sy = (1 - proj.y) / 2 * innerHeight;
  const cv = document.createElement('canvas'); cv.width = 240; cv.height = 240; const c2 = cv.getContext('2d', { willReadFrequently: true });
  c2.drawImage(g.renderer.domElement, Math.max(0, sx - 120), Math.max(0, sy - 40), 240, 240, 0, 0, 240, 240);
  const d = c2.getImageData(0, 0, 240, 240).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2];
  /* also the darkest and brightest pixel in the box, to see the range under the board */
  let mn = 999, mx = -1; for (let i = 0; i < d.length; i += 4) { const v = .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; if (v < mn) mn = v; if (v > mx) mx = v; }
  return { mean: +(s / (d.length / 4)).toFixed(1), min: Math.round(mn), max: Math.round(mx), feet: [Math.round(sx), Math.round(sy)] };
};
await p.evaluate(setup);
const base = await p.evaluate(lum);
await p.screenshot({ path: '/downloads/cf/base_full.jpg', type: 'jpeg', quality: 90 });
const rim0 = await p.evaluate(() => { const g = __g; let out = null; g.player.traverse(o => { if (o.isPointLight) { out = { i: o.intensity, d: o.distance }; o.intensity = 0; } }); const r = (0, eval)('0'); return out; });
const afterRim = await p.evaluate(lum);
await p.screenshot({ path: '/downloads/cf/rim_off_full.jpg', type: 'jpeg', quality: 90 });
const bubbleOff = await p.evaluate(() => { const g = __g; let n = 0; g.player.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHexString() === '3aa0ff') { o.visible = false; n++; } }); return n; });
const afterBubble = await p.evaluate(lum);
await p.screenshot({ path: '/downloads/cf/bubble_off_full.jpg', type: 'jpeg', quality: 90 });
console.log('BASE', JSON.stringify(base));
console.log('RIMOFF', JSON.stringify(rim0), JSON.stringify(afterRim));
console.log('BUBBLEOFF', bubbleOff, JSON.stringify(afterBubble));
await b.close();
