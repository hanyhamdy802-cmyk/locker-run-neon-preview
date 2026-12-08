import { open } from './lib.mjs';
import fs from 'fs';
fs.mkdirSync('/downloads/cs', { recursive: true });
const ALL = [['L1_day', 200], ['L3_tunnel', 2700], ['L5_spiral', 8200], ['L6_ultimate', 12200]];
const pick = process.argv.slice(2); const LV = pick.length ? ALL.filter(x => pick.includes(x[0])) : ALL;
const { b, p } = await open({ w: 390, h: 844, q: 'LOW' });
await p.waitForFunction(() => window.__g, { timeout: 90000 });
for (const [name, at] of LV) {
  await p.evaluate(([at]) => {
    const g = __g, S = g.S; g.startRun(7, at); S.run = true; S.invul = 0;
    for (const o of g.entities()) if (!['coin', 'pu'].includes(o.type)) o.s = -1e4;
    const bn = document.getElementById('banner'); if (bn) { bn.classList.remove('show'); bn.style.visibility = 'hidden'; }
    for (let i = 0; i < 8; i++) { S.invul = 0; g.upd(1 / 60); }
    g.render(); g.tuneRim(); g.render();
    g.player.children.forEach(c => { if (c.type === 'Group') c.visible = true; });
  }, [at]);
  await p.screenshot({ path: `/downloads/cs/${name}_on.png` });
  await p.evaluate(() => { const g = __g; g.player.children.forEach(c => { if (c.type === 'Group') c.visible = false; }); g.render(); });
  await p.screenshot({ path: `/downloads/cs/${name}_off.png` });
  await p.evaluate(() => { const g = __g; g.player.children.forEach(c => { if (c.type === 'Group') c.visible = true; }); g.render(); });
  console.log('done', name);
}
await b.close();
