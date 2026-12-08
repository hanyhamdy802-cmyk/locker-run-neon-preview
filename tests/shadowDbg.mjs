import { open } from './lib.mjs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.waitForFunction(() => window.__avatar, { timeout: 90000 });
const r = await p.evaluate(() => {
  const g = __g, S = g.S, T = g.THREE; g.startRun(7, 240); S.run = true;
  for (let i = 0; i < 40; i++) { S.invul = 9999; g.upd(1 / 60); }
  const sh = g.riderShadow, m = sh.material;
  const bb = new T.Box3().setFromObject(sh);
  const info = { parent: sh.parent === g.scene ? 'scene' : 'other', worldY: +bb.min.y.toFixed(2), worldYmax: +bb.max.y.toFixed(2), playerY: +g.player.position.y.toFixed(2), depthTest: m.depthTest, opacity: m.opacity, mapA: !!m.map, blend: m.blending };
  m.depthTest = false; m.color.set(0xff0000); m.opacity = 1; g.render();
  return info;
});
console.log('DBG', JSON.stringify(r));
await p.screenshot({ path: '/downloads/shadow_dbg.jpg', type: 'jpeg', quality: 92 });
await b.close();
