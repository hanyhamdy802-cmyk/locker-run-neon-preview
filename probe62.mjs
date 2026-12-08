import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 90000 }).catch(() => {});
const r = await p.evaluate(() => {
  const g = __g, S = g.S, R = window.__rider;
  g.startRun(7, 0); S.run = true;
  for (let i = 0; i < 120; i++) { S.invul = 1e9; g.upd(1 / 60); }
  const B = {}; window.__avatarModel.traverse(o => { if (o.isBone) B[o.name] = o; });
  const bd = R.board;
  const keys = ['ru', 'rl', 'rf', 'lu', 'll', 'lf'];
  const map = { ru: 'RightUpLeg', rl: 'RightLeg', rf: 'RightFoot', lu: 'LeftUpLeg', ll: 'LeftLeg', lf: 'LeftFoot' };
  const met = () => {
    R.rideW = 1; for (let i = 0; i < 3; i++) { S.invul = 1e9; g.upd(1 / 60); }
    window.__lockFeet();
    const V3 = B.LeftFoot.position.constructor; const loc = n => { const v = new V3(); B[n].getWorldPosition(v); return bd.worldToLocal(v); };
    const f = { L: loc('LeftFoot'), R: loc('RightFoot'), Lb: loc('LeftToeBase'), Rb: loc('RightToeBase') };
    const DT = R.DECK_TOP;
    const out = { lfY: +(f.L.y - DT).toFixed(3), rfY: +(f.R.y - DT).toFixed(3),
      lflat: +(f.Lb.y - f.L.y).toFixed(3), rflat: +(f.Rb.y - f.R.y).toFixed(3),
      lz: +f.L.z.toFixed(3), rz: +f.R.z.toFixed(3), lx: +f.L.x.toFixed(3), rx: +f.R.x.toFixed(3),
      ltoe: +(f.Lb.z - f.L.z).toFixed(3), rtoe: +(f.Rb.z - f.R.z).toFixed(3) };
    out.cost = Math.abs(out.lfY) * 3 + Math.abs(out.rfY) * 3 + Math.abs(out.lflat) * 2 + Math.abs(out.rflat) * 2
      + Math.abs(out.lx) * 2 + Math.abs(out.rx) * 2 + (out.lz > .42 || out.lz < -.42 ? 1 : 0) + (out.rz > .42 || out.rz < -.42 ? 1 : 0);
    return out;
  };
  const out = { zero: met() };
  // coordinate descent from zero
  let best = { ru: 0, rl: 0, rf: 0, lu: 0, ll: 0, lf: 0 }, bc = out.zero.cost;
  for (let pass = 0; pass < 3; pass++) for (const k of keys) for (const step of [.4, .2, .1, -.1, -.2, -.4]) {
    const trial = { ...best, [k]: +(best[k] + step).toFixed(3) };
    for (const kk of keys) window.__ridePose[kk] = trial[kk];
    const m = met();
    if (m.cost < bc - 1e-4) { bc = m.cost; best = trial; }
  }
  for (const kk of keys) window.__ridePose[kk] = best[kk];
  out.best = best; out.bestMetrics = met(); out.cost = +bc.toFixed(3);
  out.boardSize = (() => { const gm = bd.geometry || (bd.children[0] && bd.children[0].geometry); if (!gm) return null; gm.computeBoundingBox(); const bb = gm.boundingBox; return [+(bb.max.x-bb.min.x).toFixed(2), +(bb.max.y-bb.min.y).toFixed(2), +(bb.max.z-bb.min.z).toFixed(2)]; })();
  
  S.pu.boostT = 0; S.pu.shield = 0; S.invul = 0; for (let i = 0; i < 4; i++) g.upd(1 / 60); g.render();
  return out;
});
console.log(JSON.stringify(r, null, 1));
await p.screenshot({ path: '/downloads/stance_solved.png' });
await b.close(); process.exit(0);
