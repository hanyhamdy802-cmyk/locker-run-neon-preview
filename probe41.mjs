import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
const st = await p.evaluate(() => { const g = __g, S = g.S; let found = null;
  for (let seed = 1; seed < 40 && !found; seed++) { const { pts } = g.trackChain(seed, 160); for (let i = 120; i < pts.length - 80; i++) if (pts[i].kind === 'loop' && pts[i + 8].kind === 'loop') { let e = i; while (pts[e + 1] && pts[e + 1].kind === 'loop') e++; found = { seed, i, e }; break; } }
  if (!found) return { err: 'no loop' };
  g.startRun(found.seed, Math.max(0, found.i * 2 - 40)); S.run = true; S.invul = 999;
  const bn = document.getElementById('banner'); if (bn) bn.style.visibility = 'hidden';
  for (let k = 0; k < 240; k++) { S.invul = 999; g.upd(1/60); }
  const pts = g.pts(); const mid = Math.floor((found.i + found.e) / 2); S.s = mid * 2; g.ensure(S.s);
  for (let k = 0; k < 240; k++) { S.invul = 999; g.upd(1/60); }
  const f = pts[mid], THREE = g.THREE; const side = Math.sign(f.k) || 1;
  const pos = f.p.clone().addScaledVector(f.R, -side * 60).addScaledVector(f.U, 25).addScaledVector(f.F, -20);
  g.camera.position.copy(pos); g.camera.up.copy(f.U); g.camera.lookAt(f.p.clone()); g.camera.updateMatrixWorld(); g.render();
  const roadY = g.roadHit(pos.x, pos.y, pos.z);
  return { seed: found.seed, s: mid * 2, camY: +pos.y.toFixed(1), loopY: +f.p.y.toFixed(1), roadUnderCam: roadY === null ? null : +roadY.toFixed(1) }; });
await p.screenshot({ path: '/downloads/loop_side_60m_fc25dfb.png' });
console.log(JSON.stringify(st));
await b.close(); process.exit(0);
