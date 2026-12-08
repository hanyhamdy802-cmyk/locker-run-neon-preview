// Visual proof for the banner fix: road-surface points drawn as dots over the live frame at a level change,
// so the banner's position relative to the drivable road can be seen, not just measured.
import { open } from './lib.mjs';
import fs from 'fs';
fs.mkdirSync('/downloads/shots', { recursive: true });
const { b, p } = await open({ w: 360, h: 640 });
const info = await p.evaluate(async () => {
  const g = __g, S = g.S, cam = g.camera, LV = [0, 1000, 2500, 5000, 8000, 12000];
  g.startRun(7); S.run = true; S.invul = 1e9;
  const bub = g.player.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry'); if (bub) bub.visible = false; for (const o of g.entities()) if (!['coin', 'pu'].includes(o.type)) o.s = -1e4;
  S.s = LV[2] - 3; g.ensure(S.s); for (let i = 0; i < 4; i++) { S.invul = 1e9; g.upd(1 / 60); }
  let fired = false; for (let i = 0; i < 240 && !fired; i++) { S.invul = 1e9; g.upd(1 / 60); if (document.getElementById('banner').classList.contains('show')) fired = true; }
  for (let i = 0; i < 30; i++) { S.invul = 1e9; g.upd(1 / 60); }
  g.render();
  const st = document.getElementById('stage').getBoundingClientRect(), bn = document.getElementById('banner').getBoundingClientRect(), pts = [];
  for (let s = S.s + 2; s < S.s + 150; s += 4) { const f = g.sample(s); for (const x of [-4.2, 4.2]) { const v = f.p.clone().addScaledVector(f.R, x).project(cam); if (v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1) pts.push([(v.x + 1) / 2 * st.width + st.left, (1 - v.y) / 2 * st.height + st.top]); } }
  for (const q of pts) { const d = document.createElement('div'); d.style.cssText = `position:fixed;left:${q[0] - 2}px;top:${q[1] - 2}px;width:4px;height:4px;background:#00ff66;z-index:99;border-radius:2px`; document.body.appendChild(d); }
  return { level: S.level + 1, s: Math.round(S.s), banner: [Math.round(bn.top - st.top), Math.round(bn.bottom - st.top)], roadTop: Math.round(Math.min(...pts.map(q => q[1]))), dots: pts.length };
});
console.log(JSON.stringify(info));
await p.screenshot({ path: '/downloads/shots/banner_proof_L3_dots.png' });
await b.close();
