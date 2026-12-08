import { open } from './lib.mjs';
const { b, p } = await open({ w: 390, h: 844, q: 'LOW' });
await p.waitForFunction(() => window.__avatar, { timeout: 120000 });
const LV = [['L1_day', 200], ['L3_tunnel', 2700], ['L5_spiral', 8200], ['L6_ultimate', 12200]];
for (const [name, at] of LV) {
  const ok = await p.evaluate(([at]) => {
    const g = __g, S = g.S; g.startRun(7, at); S.run = true;
    for (const o of g.entities()) if (!['coin', 'pu'].includes(o.type)) o.s = -1e4;
    for (let i = 0; i < 40; i++) { S.invul = 9999; g.upd(1 / 60); }
    S.invul = 0; S.pu.shield = 0; S.boostT = 0; for (let i = 0; i < 6; i++) g.upd(1 / 60); /* let the camera settle, then drop invulnerability so the shield bubble goes away */
    g.render();
    const pv = g.player.position.clone().project(g.camera);
    return { bubble: g.player.children.some(o => o.isMesh && o.material && o.material.color && o.material.color.getHexString() === '3aa0ff' && o.visible), x: Math.round((pv.x + 1) / 2 * innerWidth), y: Math.round((1 - pv.y) / 2 * innerHeight) };
  }, [at]);
  await p.screenshot({ path: `/downloads/cf/${name}_on.png` });
  await p.evaluate(() => { const g = __g; g.player.children.forEach(c => { if (c.type === 'Group') c.visible = false; }); g.riderShadow.visible = false; g.render(); });
  await p.screenshot({ path: `/downloads/cf/${name}_off.png` });
  await p.evaluate(() => { const g = __g; g.player.children.forEach(c => { if (c.type === 'Group') c.visible = true; }); g.riderShadow.visible = true; g.render(); });
  console.log('L', name, JSON.stringify(ok));
}
await b.close();
