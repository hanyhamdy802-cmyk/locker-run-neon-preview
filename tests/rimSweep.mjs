import { open } from './lib.mjs';
const { b, p } = await open({ w: 390, h: 844, q: 'LOW' });
await p.waitForFunction(() => window.__avatar, { timeout: 120000 });
const LV = [['L3_tunnel', 2700], ['L6_ultimate', 12200]];
for (const [name, at] of LV) {
  await p.evaluate(([at]) => {
    const g = __g, S = g.S; g.startRun(7, at); S.run = true;
    for (const o of g.entities()) if (!['coin', 'pu'].includes(o.type)) o.s = -1e4;
    for (let i = 0; i < 40; i++) { S.invul = 9999; g.upd(1 / 60); }
    S.invul = 0; S.pu.shield = 0; S.boostT = 0; for (let i = 0; i < 6; i++) g.upd(1 / 60); g.render();
  }, [at]);
  for (const it of [7.5, 14, 22, 32]) {
    await p.evaluate(([it]) => { const g = __g; g.player.traverse(o => { if (o.isPointLight) o.intensity = it; }); g.render(); }, [it]);
    await p.screenshot({ path: `/downloads/cf/sw_${name}_${it}_on.png` });
    await p.evaluate(() => { const g = __g; g.player.children.forEach(c => { if (c.type === 'Group') c.visible = false; }); g.riderShadow.visible = false; g.render(); });
    await p.screenshot({ path: `/downloads/cf/sw_${name}_${it}_off.png` });
    await p.evaluate(() => { const g = __g; g.player.children.forEach(c => { if (c.type === 'Group') c.visible = true; }); g.riderShadow.visible = true; g.render(); });
  }
}
await b.close();
