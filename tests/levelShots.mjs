import { open } from './lib.mjs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.waitForFunction(() => window.__avatar, { timeout: 90000 });
const LV = [['L1', 120], ['L2', 1500], ['L3', 3000], ['L4', 5600], ['L5', 8600], ['L6', 12500]];
for (const [name, at] of LV) {
  const info = await p.evaluate(([at]) => {
    const g = __g, S = g.S; g.startRun(7, at); S.run = true; S.invul = 999;
    const bn = document.getElementById('banner'); if (bn) { bn.classList.remove('show'); bn.style.visibility = 'hidden'; }
    for (let i = 0; i < 30; i++) { S.invul = 999; g.upd(1 / 60); }
    S.invul = 999; g.upd(1 / 1000); g.render(); /* stay invulnerable: clearing it let a passing obstacle end the run and L4/L5 shot the game-over screen */
    return { level: S.level + 1, s: Math.round(S.s), calls: g.info().calls, tris: g.info().tris };
  }, [at]);
  await p.screenshot({ path: `/downloads/lv_${name}.jpg`, type: 'jpeg', quality: 92 });
  console.log('shot', name, JSON.stringify(info));
}
await b.close();
