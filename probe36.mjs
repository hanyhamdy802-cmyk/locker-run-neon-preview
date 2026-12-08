import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
const st = await p.evaluate(() => { const g = __g, S = g.S; g.startRun(7, 0); S.run = true;
  for (let i = 0; i < 200; i++) { S.invul = 1e9; g.upd(1/60); }
  let tgt = null; for (const e of g.entities()) if (e.type === 'block' && !e.m.userData.high && e.s > S.s + 40) { tgt = e; break; }
  if (!tgt) return { err: 'no block' };
  const ts = tgt.s, tl = tgt.lane;
  g.startRun(7, 0); g.advance(Math.max(0, ts - 40));
  for (let i = 0; i < 240; i++) { S.invul = 1e9; g.upd(1/60); }
  // step forward until the block is ~7 m ahead
  for (let i = 0; i < 900 && (ts - S.s) > 7; i++) { S.invul = 1e9; g.upd(1/60); }
  S.lane = tl; S.x = tl * 2.4;
  for (let i = 0; i < 60; i++) { S.invul = 1e9; g.upd(1/60); }
  S.invul = 0; S.pu.shield = 0; S.pu.boostT = 0; const bn = document.getElementById('banner'); if (bn) bn.style.visibility = 'hidden';
  g.upd(1/60); g.render();
  let blk = null; for (const e of g.entities()) if (e.type === 'block' && Math.abs(e.s - ts) < 1) blk = { h: +e.h.toFixed(2), d: +(e.s - S.s).toFixed(1), lane: e.lane };
  return { s: Math.round(S.s), blk }; });
await p.screenshot({ path: '/downloads/block145_close_262cea7.png' });
console.log(JSON.stringify(st));
await b.close(); process.exit(0);
