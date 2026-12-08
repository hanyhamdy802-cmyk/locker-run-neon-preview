// vertical camera dead zone: how much of the player's vertical motion reaches the camera
import { open } from './lib.mjs';
const { b, p } = await open({ w: 450, h: 800, q: 'LOW' });
const out = await p.evaluate(() => {
  const g = __g, S = g.S, res = {};
  const run = (jumpEvery) => {
    g.startRun(7, 5); S.run = true;
    let pPrev = S.y, cPrev = g.camera.position.y, pSum = 0, cSum = 0, cMax = 0;
    for (let i = 0; i < 1200; i++) { S.invul = 1e9; if (jumpEvery && i % jumpEvery === 0 && S.y <= .05) g.act.jump(); g.upd(1 / 60);
      pSum += Math.abs(S.y - pPrev); cSum += Math.abs(g.camera.position.y - cPrev); cMax = Math.max(cMax, Math.abs(g.camera.position.y - cPrev)); pPrev = S.y; cPrev = g.camera.position.y; }
    return { playerTravel: +pSum.toFixed(2), cameraTravel: +cSum.toFixed(2), ratio: +(cSum / Math.max(1e-6, pSum)).toFixed(3), camMaxStep: +cMax.toFixed(3) };
  };
  res.withJumps = run(90);
  res.flat = run(0);
  res.dzValue = S.dzY;
  return res;
});
console.log(JSON.stringify(out));
await b.close();
