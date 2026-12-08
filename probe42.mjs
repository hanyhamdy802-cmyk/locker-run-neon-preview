import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
const st = await p.evaluate(() => { const g = __g, S = g.S; let found = null;
  for (let seed = 1; seed < 40 && !found; seed++) { const { pts } = g.trackChain(seed, 160); for (let i = 120; i < pts.length - 80; i++) if (pts[i].kind === 'loop' && pts[i + 8].kind === 'loop') { let e = i; while (pts[e + 1] && pts[e + 1].kind === 'loop') e++; found = { seed, i, e }; break; } }
  if (!found) return { err: 'no loop' };
  g.startRun(found.seed, 0); S.run = true;
  g.advance(Math.max(0, found.i * 2 - 60));
  for (let k = 0; k < 240; k++) { S.invul = 999; g.upd(1/60); }
  const mid = Math.floor((found.i + found.e) / 2);
  for (let k = 0; k < 400 && S.s < mid * 2; k++) { S.invul = 999; g.upd(1/60); }
  S.invul = 0; S.pu.shield = 0; S.pu.boostT = 0;
  const bn = document.getElementById('banner'); if (bn) bn.style.visibility = 'hidden';
  g.upd(1/60); g.render();
  return { seed: found.seed, s: Math.round(S.s), loopSpan: [found.i * 2, found.e * 2], y: +S.y.toFixed(1) }; });
await p.screenshot({ path: '/downloads/loop_ride_fc25dfb.png' });
console.log(JSON.stringify(st));
await b.close(); process.exit(0);
