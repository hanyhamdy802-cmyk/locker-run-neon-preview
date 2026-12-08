// Player-vs-road contrast (feel-numbers item 13: 3:1). Captures the same frame twice, once with the
// player meshes hidden, so the exact player silhouette and the road pixels behind it can be compared.
import { open } from './lib.mjs';
import fs from 'fs';
fs.mkdirSync('/downloads/contrast', { recursive: true });
const { b, p } = await open({ w: 1080, h: 1920 });
const LV = [0, 1000, 2500, 5000, 8000, 12000];
const out = [];
const ALL = [['L1_day', 0], ['L2_street', 1], ['L3_tunnel', 2], ['L4_bridge', 3], ['L5_spiral', 4], ['L6_ultimate', 5]];
const pick = process.argv.slice(2); const sel = pick.length ? ALL.filter(x => pick.includes(x[0])) : ALL;
for (const [name, lv] of sel) {
  const info = await p.evaluate(([lv, at]) => {
    const g = __g, S = g.S; g.startRun(7, at); S.run = true; S.invul = 0;
    for (const o of g.entities()) if (!['coin', 'pu'].includes(o.type)) o.s = -1e4;
    const bn = document.getElementById('banner'); bn.classList.remove('show'); bn.style.visibility = 'hidden';
    for (let i = 0; i < 90; i++) { S.invul = 0; g.upd(1 / 60); }
    g.render();
    const pr = g.player.getWorldPosition(new g.THREE.Vector3());
    const cam = g.camera; const v = pr.clone().project(cam);
    return { level: lv + 1, s: Math.round(S.s), speed: +S.speed.toFixed(1), px: Math.round((v.x + 1) / 2 * 1080), py: Math.round((1 - v.y) / 2 * 1920), camY: +cam.position.y.toFixed(2) };
  }, [lv, LV[lv] + 200]);
  await p.screenshot({ path: `/downloads/contrast/${name}_on.png` });
  await p.evaluate(() => { const g = __g; g.player.children.forEach(c => { if (c.type === 'Group') c.visible = false; }); g.render(); });
  await p.screenshot({ path: `/downloads/contrast/${name}_off.png` });
  await p.evaluate(() => { const g = __g; g.player.children.forEach(c => { if (c.type === 'Group') c.visible = true; }); g.render(); });
  out.push(info);
}
console.log(JSON.stringify(out));
await b.close();
