import { open } from './lib.mjs';
const { b, p } = await open({ w: 720, h: 1280, q: 'LOW' });
await p.waitForFunction(() => window.__avatar, { timeout: 120000 });
for (const [name, at] of [['L1', 120], ['L3', 3000], ['L6', 12500]]) {
  const info = await p.evaluate(([at]) => {
    const g = __g, S = g.S; g.startRun(7, at); S.run = true;
    const bn = document.getElementById('banner'); if (bn) { bn.classList.remove('show'); bn.style.visibility = 'hidden'; }
    for (let i = 0; i < 40; i++) { S.invul = 9999; g.upd(1 / 60); }
    S.invul = 0; S.pu.shield = 0; S.boostT = 0;
    g.player.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHexString() === '3aa0ff') o.visible = false; });
    g.render();
    return { level: S.level + 1, s: Math.round(S.s), over: !!S.over, calls: g.info().calls };
  }, [at]);
  await p.screenshot({ path: `/downloads/fin_${name}.png` });
  await p.evaluate(() => { const g = __g; g.player.children.forEach(c => { if (c.type === 'Group') c.visible = false; }); g.riderShadow.visible = false; g.render(); });
  await p.screenshot({ path: `/downloads/fin_${name}_off.png` });
  await p.evaluate(() => { const g = __g; g.player.children.forEach(c => { if (c.type === 'Group') c.visible = true; }); g.riderShadow.visible = true; g.render(); });
  console.log('SHOT', name, JSON.stringify(info));
}
await b.close();
