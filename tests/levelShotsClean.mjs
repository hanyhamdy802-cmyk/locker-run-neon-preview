import { open } from './lib.mjs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.waitForFunction(() => window.__avatar, { timeout: 120000 });
const LV = [['L1', 120], ['L2', 1500], ['L3', 3000], ['L4', 5600], ['L5', 8600], ['L6', 12500]];
for (const [name, at] of LV) {
  const info = await p.evaluate(([at]) => {
    const g = __g, S = g.S; g.startRun(7, at); S.run = true;
    const bn = document.getElementById('banner'); if (bn) { bn.classList.remove('show'); bn.style.visibility = 'hidden'; }
    for (let i = 0; i < 40; i++) { S.invul = 9999; g.upd(1 / 60); }
    /* no update after this point: dropping invulnerability and stepping frames crashed the run and the shot came back
       as the game-over screen (L3 and L6 on 0e5b47b). Clear the state and hide the shield bubble directly instead. */
    S.invul = 0; S.pu.shield = 0; S.boostT = 0;
    /* hide the shield/boost bubble by its geometry, not its colour: a boost tints it gold, so a colour match missed it and
       a huge translucent sphere sat over the rider in the L3 and L6 shots. */
    g.player.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'SphereGeometry' && o.geometry.parameters && o.geometry.parameters.radius === 1.3) o.visible = false; });
    g.render();
    const cam = g.camera; cam.updateMatrixWorld(); const W = innerWidth, H = innerHeight;
    const proj = v => { const q = v.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
    let onRoad = 0, nearest = 1e9;
    for (const e of g.entities()) { if (e.type === 'coin' || e.type === 'pu' || !e.m.parent) continue; const d = e.s - S.s; if (d < 0.5 || d > 90) continue;
      const f = g.sample(e.s); const v = new g.THREE.Vector3(); e.m.getWorldPosition(v); const sc = proj(v);
      const eL = proj(f.p.clone().addScaledVector(f.R, -6.2)), eR = proj(f.p.clone().addScaledVector(f.R, 6.2));
      if (sc[0] < eL[0] - 4 || sc[0] > eR[0] + 4) continue; if (sc[1] > H - 40 || sc[1] < 60) continue; onRoad++; nearest = Math.min(nearest, d); }
    const bubble = g.player.children.some(o => o.isMesh && o.material && o.material.color && o.material.color.getHexString() === '3aa0ff' && o.visible);
    return { level: S.level + 1, s: Math.round(S.s), over: !!S.over, bubble, onRoad, nearest: nearest === 1e9 ? null : +nearest.toFixed(1), calls: g.info().calls };
  }, [at]);
  await p.screenshot({ path: `/downloads/lv6_${name}.jpg`, type: 'jpeg', quality: 92 });
  console.log('shot', name, JSON.stringify(info));
}
await b.close();
;
