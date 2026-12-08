// solve each level's speed for a target read rate (screen heights per second), using the live projection and the FOV ramp
import { open } from './lib.mjs';
const TARGET = [1.45, 1.50, 1.58, 1.68, 1.80, 1.92];
const { b, p } = await open({ w: 1080, h: 1920 });
const out = await p.evaluate((TARGET) => {
  const g = __g, T = g.THREE, S = g.S, LV = [0, 1000, 2500, 5000, 8000, 12000], res = [];
  const worldH = () => { g.render(); const H = g.renderer.domElement.height / g.renderer.getPixelRatio(); const cam = g.camera;
    const pp = new T.Vector3(); g.player.getWorldPosition(pp); const a = pp.clone().project(cam), c = pp.clone().add(new T.Vector3(0, 1, 0)).project(cam);
    const pxPerM = Math.abs(c.y - a.y) * H / 2; return H / pxPerM; };
  for (let l = 0; l < 6; l++) {
    g.startRun(7, LV[l] + (l ? 5 : 0)); S.run = true;
    for (let i = 0; i < 60; i++) { S.invul = 999; g.upd(1 / 60); }
    let v = TARGET[l] * 14;
    for (let k = 0; k < 5; k++) { S.speed = v; S.mul = 1; g.upd(1 / 60); const wh = worldH(); v = TARGET[l] * wh; }
    S.speed = v; S.mul = 1; g.upd(1 / 60); const wh = worldH();
    res.push({ level: l + 1, speed: +v.toFixed(2), worldH: +wh.toFixed(2), rate: +(v / wh).toFixed(3), fov: +g.camera.fov.toFixed(1), riderPct: +(1.62 / wh * 100).toFixed(1) });
  }
  return res;
}, TARGET);
for (const r of out) console.log(`L${r.level} speed ${r.speed} m/s  worldH ${r.worldH}  rate ${r.rate}  fov ${r.fov}  rider ${r.riderPct}%`);
await b.close();
