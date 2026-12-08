import { open } from './lib.mjs';
import fs from 'fs';
fs.mkdirSync('/downloads/contrast2', { recursive: true });
const name = process.argv[2] || 'L1_day';
const LV = { L1_day: 200, L3_tunnel: 2700, L5_spiral: 8200, L6_ultimate: 12200 };
const at = LV[name];
const { b, p } = await open({ w: 1080, h: 1920 });
await p.waitForFunction(() => window.__g, { timeout: 90000 });
const info = await p.evaluate(([at]) => {
  const g = __g, S = g.S; g.startRun(7, at); S.run = true; S.invul = 0;
  for (const o of g.entities()) if (!['coin', 'pu'].includes(o.type)) o.s = -1e4;
  const bn = document.getElementById('banner'); if (bn) { bn.classList.remove('show'); bn.style.visibility = 'hidden'; }
  for (let i = 0; i < 24; i++) { S.invul = 0; g.upd(1 / 60); }
  g.render(); g.tuneRim(); g.render();
  const pr = g.player.getWorldPosition(new g.THREE.Vector3()); const v = pr.clone().project(g.camera);
  return { level: S.level + 1, s: Math.round(S.s), px: Math.round((v.x + 1) / 2 * 1080), py: Math.round((1 - v.y) / 2 * 1920) };
}, [at]);
await p.screenshot({ path: `/downloads/contrast2/${name}_on.png` });
await p.evaluate(() => { const g = __g; g.player.children.forEach(c => { if (c.type === 'Group') c.visible = false; }); g.render(); });
await p.screenshot({ path: `/downloads/contrast2/${name}_off.png` });
console.log('SHOT', JSON.stringify(info));
await b.close();
