import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
const st = await p.evaluate(() => { const g = __g, S = g.S;
  let s0 = 0; while (s0 < 4000 && g.levelAt(s0) !== 1) s0 += 2;
  g.startRun(7, 0); g.advance(Math.max(0, s0 - 30));
  for (let i = 0; i < 240; i++) { S.invul = 1e9; g.upd(1/60); }
  S.invul = 0; S.pu.shield = 0; S.pu.boostT = 0; const bn = document.getElementById('banner'); if (bn) bn.style.visibility = 'hidden';
  g.upd(1/60); g.render();
  return { s: Math.round(S.s), boundary: s0, level: g.levelAt(S.s) + 1 }; });
await p.screenshot({ path: '/downloads/seam_L1L2_settled_7669695.png' });
console.log(JSON.stringify(st));
await b.close(); process.exit(0);
