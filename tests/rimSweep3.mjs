import { open } from './lib.mjs';
const { b, p } = await open({ w: 390, h: 844, q: 'LOW' });
await p.waitForFunction(() => window.__avatar, { timeout: 120000 });
for (const [name, at] of [['L3_tunnel', 2700], ['L6_ultimate', 12200]]) {
  await p.evaluate(([at]) => {
    const g = __g, S = g.S; g.startRun(7, at); S.run = true;
    for (const o of g.entities()) if (!['coin', 'pu'].includes(o.type)) o.s = -1e4;
    for (let i = 0; i < 40; i++) { S.invul = 9999; g.upd(1 / 60); }
    S.invul = 0; S.pu.shield = 0; S.boostT = 0; for (let i = 0; i < 6; i++) g.upd(1 / 60); g.render();
    g.player.traverse(o => { if (o.isPointLight) { o.intensity = 32; o.decay = 2; o.distance = 4; } });
  }, [at]);
  for (const [tag, em] of [['em0', 0x000000], ['em1a', 0x1a1a1a], ['em2e', 0x2e2e2e], ['em44', 0x444444]]) {
    await p.evaluate(([em]) => { const g = __g; g.player.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { o.material.emissive.setHex(em); o.material.needsUpdate = true; } }); g.render(); }, [em]);
    await p.screenshot({ path: `/downloads/cf/r3_${name}_${tag}_on.png` });
    await p.evaluate(() => { const g = __g; g.player.children.forEach(c => { if (c.type === 'Group') c.visible = false; }); g.riderShadow.visible = false; g.render(); });
    await p.screenshot({ path: `/downloads/cf/r3_${name}_${tag}_off.png` });
    await p.evaluate(() => { const g = __g; g.player.children.forEach(c => { if (c.type === 'Group') c.visible = true; }); g.riderShadow.visible = true; g.render(); });
  }
}
await b.close();
