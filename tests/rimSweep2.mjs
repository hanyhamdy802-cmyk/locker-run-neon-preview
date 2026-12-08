import { open } from './lib.mjs';
const { b, p } = await open({ w: 390, h: 844, q: 'LOW' });
await p.waitForFunction(() => window.__avatar, { timeout: 120000 });
const CFG = [['d2_32', 32, 2, 4.0], ['d1_8', 8, 1, 4.0], ['d1_16', 16, 1, 4.0], ['d0_4', 4, 0, 4.0]];
for (const [name, at] of [['L3_tunnel', 2700], ['L6_ultimate', 12200]]) {
  await p.evaluate(([at]) => {
    const g = __g, S = g.S; g.startRun(7, at); S.run = true;
    for (const o of g.entities()) if (!['coin', 'pu'].includes(o.type)) o.s = -1e4;
    for (let i = 0; i < 40; i++) { S.invul = 9999; g.upd(1 / 60); }
    S.invul = 0; S.pu.shield = 0; S.boostT = 0; for (let i = 0; i < 6; i++) g.upd(1 / 60); g.render();
  }, [at]);
  for (const [tag, inten, dec, dist] of CFG) {
    await p.evaluate(([inten, dec, dist]) => { const g = __g; g.player.traverse(o => { if (o.isPointLight) { o.intensity = inten; o.decay = dec; o.distance = dist; } }); g.render(); }, [inten, dec, dist]);
    await p.screenshot({ path: `/downloads/cf/r2_${name}_${tag}_on.png` });
    await p.evaluate(() => { const g = __g; g.player.children.forEach(c => { if (c.type === 'Group') c.visible = false; }); g.riderShadow.visible = false; g.render(); });
    await p.screenshot({ path: `/downloads/cf/r2_${name}_${tag}_off.png` });
    await p.evaluate(() => { const g = __g; g.player.children.forEach(c => { if (c.type === 'Group') c.visible = true; }); g.riderShadow.visible = true; g.render(); });
  }
}
await b.close();
