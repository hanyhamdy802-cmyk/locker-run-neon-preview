import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
const hs = await p.evaluate(() => { const g = __g, S = g.S, out = [];
  for (let lv = 0; lv <= 5; lv++) { let s0 = 0; while (s0 < 9000 && g.levelAt(s0) !== lv) s0 += 4; g.startRun(777, 0); g.advance(s0 + 200);
    for (let i = 0; i < 10; i++) { S.invul = 1e9; g.upd(1/30); }
    let mx = 0, mn = 9; for (const e of g.entities()) if (e.type === 'block') { mx = Math.max(mx, e.h); mn = Math.min(mn, e.h); }
    out.push({ level: lv + 1, maxBlockH: +mx.toFixed(2), minBlockH: +mn.toFixed(2) }); }
  return out; });
console.log('HEIGHTS', JSON.stringify(hs));
const shot = async (name, fn) => { const st = await p.evaluate(fn); await p.screenshot({ path: '/downloads/' + name + '.png' }); console.log('shot', name, JSON.stringify(st)); };
await shot('block145_7669695', () => { const g = __g, S = g.S; g.startRun(7, 0); S.run = true;
  for (let i = 0; i < 300; i++) { S.invul = 1e9; g.upd(1/60); }
  let best = null; for (const e of g.entities()) if (e.type === 'block' && !e.m.userData.high && e.s > S.s + 30) { best = e; break; }
  if (best) { g.startRun(7, 0); g.advance(Math.max(0, best.s - 9)); for (let i = 0; i < 30; i++) { S.invul = 1e9; g.upd(1/60); } }
  S.invul = 0; S.pu.shield = 0; S.pu.boostT = 0; const bn = document.getElementById('banner'); if (bn) bn.style.visibility = 'hidden';
  g.upd(1/1000); g.render();
  let blk = null; for (const e of g.entities()) if (e.type === 'block' && e.s > S.s - 2 && e.s < S.s + 14) blk = { h: +e.h.toFixed(2), d: +(e.s - S.s).toFixed(1) };
  return { s: Math.round(S.s), block: blk }; });
await shot('transition_L1L2_7669695', () => { const g = __g, S = g.S; let s0 = 0; while (s0 < 4000 && g.levelAt(s0) !== 1) s0 += 2;
  g.startRun(7, 0); g.advance(Math.max(0, s0 - 14)); for (let i = 0; i < 30; i++) { S.invul = 1e9; g.upd(1/60); }
  S.invul = 0; S.pu.shield = 0; S.pu.boostT = 0; const bn = document.getElementById('banner'); if (bn) bn.style.visibility = 'hidden';
  g.upd(1/1000); g.render(); return { s: Math.round(S.s), boundary: s0, level: g.levelAt(S.s) + 1 }; });
await b.close(); process.exit(0);
