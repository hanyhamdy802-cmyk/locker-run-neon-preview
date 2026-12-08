// Clean high-resolution review shots (feel review 21:21 item 3): no banner, no shield bubble, 1080x1920,
// named by level + view. Each gameplay shot waits for a frame with no obstacle within 28 m and no camera push.
import { open } from './lib.mjs';
import fs from 'fs';
fs.mkdirSync('/downloads/shots', { recursive: true });
const { b, p } = await open({ w: 1080, h: 1920 });
const shots = [
  { file: 'L1_day_road-ahead', seed: 7, at: 300, view: 'run' },
  { file: 'L2_skybridges_horizon', seed: 7, at: 1300, view: 'horizon' },
  { file: 'L5_spiral_road-ahead', seed: 7, at: 8300, view: 'run' },
  { file: 'L6_ultimate_road-ahead', seed: 7, at: 12300, view: 'run' },
  { file: 'L1_towers_outside_road', seed: 7, at: 420, view: 'above' },
];
const out = [];
for (const s of shots) {
  const info = await p.evaluate((s) => {
    const g = __g, S = g.S, cam = g.camera, THREE = g.THREE;
    g.startRun(s.seed, s.at); S.run = true; S.invul = 1e9;
    const bn = document.getElementById('banner'); bn.classList.remove('show'); bn.style.visibility = 'hidden';
    const clear = () => !g.entities().some(e => !['coin', 'pu'].includes(e.type) && e.s > S.s - 3 && e.s < S.s + 28) && (S.camPush || 0) < .1;
    let waited = 0;
    for (let i = 0; i < 900; i++) { S.invul = 1e9; g.upd(1 / 60); waited++; if (clear()) break; }
    for (let i = 0; i < 12; i++) { S.invul = 1e9; g.upd(1 / 60); }   // let the camera settle
    const bub = g.player.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry'); if (bub) bub.visible = false;
    if (s.view === 'horizon') {
      const f = g.sample(S.s + 10);
      cam.position.copy(f.p).addScaledVector(f.U, 5).addScaledVector(f.F, -9);
      cam.up.copy(f.U); cam.lookAt(f.p.clone().addScaledVector(f.F, 60).addScaledVector(f.U, 3)); cam.updateMatrixWorld();
    } else if (s.view === 'above') {
      const a = g.sample(S.s + 10), m = g.sample(S.s + 34);
      cam.position.copy(m.p).addScaledVector(m.R, 26).addScaledVector(m.U, 24).addScaledVector(m.F, -14);
      cam.up.copy(m.U); cam.lookAt(m.p.clone().addScaledVector(m.F, 8)); cam.updateMatrixWorld();
    }
    g.render(); g.tuneRim(); g.render();
    return { level: S.level + 1, s: Math.round(S.s), waited, camPush: +(S.camPush || 0).toFixed(2) };
  }, s);
  await p.screenshot({ path: `/downloads/shots/${s.file}.png` });
  out.push({ ...s, ...info });
}
console.log(JSON.stringify(out));
await b.close();
