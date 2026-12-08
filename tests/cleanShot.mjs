import { open } from './lib.mjs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.waitForFunction(() => window.__avatar, { timeout: 120000 });
const box = () => {
  const g = __g; g.render();
  const pv = g.player.position.clone(); const proj = pv.clone().project(g.camera);
  const sx = (proj.x + 1) / 2 * innerWidth, sy = (1 - proj.y) / 2 * innerHeight;
  const cv = document.createElement('canvas'); cv.width = 240; cv.height = 240; const c2 = cv.getContext('2d', { willReadFrequently: true });
  c2.drawImage(g.renderer.domElement, Math.max(0, sx - 120), Math.max(0, sy - 30), 240, 240, 0, 0, 240, 240);
  const d = c2.getImageData(0, 0, 240, 240).data; let s = 0, mn = 999, mx = -1;
  for (let i = 0; i < d.length; i += 4) { const v = .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; s += v; if (v < mn) mn = v; if (v > mx) mx = v; }
  return { mean: +(s / (d.length / 4)).toFixed(1), min: Math.round(mn), max: Math.round(mx), feet: [Math.round(sx), Math.round(sy)] };
};
const r = await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 240); S.run = true;
  for (let i = 0; i < 40; i++) { S.invul = 9999; g.upd(1 / 60); }
  S.invul = 0; S.pu.shield = 0; S.boostT = 0; g.upd(1 / 1000); /* no invulnerability: the shield bubble is a test-harness artifact */
  return { bubbleVisible: g.player.children.some(o => o.isMesh && o.material && o.material.color && o.material.color.getHexString() === '3aa0ff' && o.visible), invul: S.invul };
});
console.log('STATE', JSON.stringify(r));
const withShadow = await p.evaluate(box);
await p.screenshot({ path: '/downloads/cf/clean.jpg', type: 'jpeg', quality: 92 });
const noShadow = await p.evaluate(() => { const g = __g; g.riderShadow.visible = false; return true; });
const without = await p.evaluate(box);
await p.screenshot({ path: '/downloads/cf/clean_noshadow.jpg', type: 'jpeg', quality: 92 });
await p.evaluate(() => { __g.riderShadow.visible = true; __g.render(); });
console.log('WITH', JSON.stringify(withShadow));
console.log('WITHOUT', JSON.stringify(without));
await b.close();
