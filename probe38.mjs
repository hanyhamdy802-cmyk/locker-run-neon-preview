import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
const st = await p.evaluate(() => { const g = __g, S = g.S; g.startRun(7, 0); S.run = true;
  let hit = null;
  for (let i = 0; i < 6000 && !hit; i++) {
    S.invul = 1e9; g.upd(1/60);
    for (const e of g.entities()) if (e.type === 'block' && !e.m.userData.high && e.s - S.s > 6 && e.s - S.s < 9 && Math.abs(e.lane - S.lane) <= 0) hit = { s: e.s, lane: e.lane, h: +e.h.toFixed(2) };
  }
  if (!hit) return { err: 'no block in lane' };
  S.invul = 0; S.pu.shield = 0; S.pu.boostT = 0; S.over = false;
  const bn = document.getElementById('banner'); if (bn) bn.style.visibility = 'hidden';
  g.upd(1/1000); g.render();
  return { s: Math.round(S.s), block: hit }; });
await p.screenshot({ path: '/downloads/block145_close_262cea7.png' });
console.log(JSON.stringify(st));
await b.close(); process.exit(0);
