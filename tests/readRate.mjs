// verify the shipped speed table against the target read rates, and measure the standstill acceleration time
import { open } from './lib.mjs';
const TARGET = [1.45, 1.50, 1.58, 1.68, 1.80, 1.92];
const { b, p } = await open({ w: 1080, h: 1920 });
const out = await p.evaluate((TARGET) => {
  const g = __g, T = g.THREE, S = g.S, LV = [0, 1000, 2500, 5000, 8000, 12000], res = [];
  const worldH = () => { g.render(); const H = g.renderer.domElement.height / g.renderer.getPixelRatio(); const cam = g.camera;
    const pp = new T.Vector3(); g.player.getWorldPosition(pp); const a = pp.clone().project(cam), c = pp.clone().add(new T.Vector3(0, 1, 0)).project(cam);
    return H / (Math.abs(c.y - a.y) * H / 2); };
  for (let l = 0; l < 6; l++) {
    g.startRun(7, LV[l] + (l ? 5 : 0)); S.run = true;
    for (let i = 0; i < 120; i++) { S.invul = 999; g.upd(1 / 60); }
    const wh = worldH(), v = S.speed;
    res.push({ level: l + 1, speed: +v.toFixed(2), worldH: +wh.toFixed(2), rate: +(v / wh).toFixed(3), target: TARGET[l], delta: +(v / wh - TARGET[l]).toFixed(3) });
  }
  g.startRun(7, 5); S.run = true; S.mul = .02; let t = 0;
  while (S.mul < .95 && t < 12) { S.invul = 999; g.upd(1 / 60); t += 1 / 60; }
  return { rows: res, accelTo95_s: +t.toFixed(2), cap: +S.speed.toFixed(2) };
}, TARGET);
for (const r of out.rows) console.log(`L${r.level} speed ${r.speed} m/s worldH ${r.worldH} rate ${r.rate} target ${r.target} delta ${r.delta}`);
console.log('accel 2%->95% of cap:', out.accelTo95_s, 's  cap', out.cap);
await b.close();
