// camera world-height coverage: how many screen heights per second the world scrolls at each level's speed
import { open } from './lib.mjs';
const { b, p } = await open({ w: 1080, h: 1920 });
const out = await p.evaluate(() => {
  const g = __g, T = g.THREE, S = g.S, res = [];
  const LV = [0, 1000, 2500, 5000, 8000, 12000];
  for (let l = 0; l < 6; l++) {
    g.startRun(7, LV[l] + (l ? 5 : 0)); S.run = true;
    for (let i = 0; i < 90; i++) { S.invul = 999; g.upd(1 / 60); }
    g.render();
    const H = g.renderer.domElement.height / g.renderer.getPixelRatio();
    const cam = g.camera;
    const pp = new T.Vector3(); g.player.getWorldPosition(pp);
    const a = pp.clone().project(cam), c2 = pp.clone().add(new T.Vector3(0, 1, 0)).project(cam);
    const pxPerM = Math.abs(c2.y - a.y) * H / 2;           // screen pixels per metre at the player's depth
    const worldScreenH = H / pxPerM;                        // world metres that fill the screen height there
    res.push({ level: l + 1, speed: +S.speed.toFixed(1), fov: +cam.fov.toFixed(1), worldScreenHeight_m: +worldScreenH.toFixed(2),
      screenHeightsPerSec: +(S.speed / worldScreenH).toFixed(2), riderScreenFraction: +(1.62 / worldScreenH * 100).toFixed(1),
      camY: +S.camY.toFixed(2), playerY: +S.y.toFixed(2) });
  }
  return res;
});
console.log(JSON.stringify(out, null, 1));
await b.close();
