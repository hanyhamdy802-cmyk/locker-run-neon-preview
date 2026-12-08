import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 90000 }).catch(() => {});
const r = await p.evaluate(() => {
  const g = __g, S = g.S, out = {};
  g.startRun(7, 0); S.run = true;
  for (let i = 0; i < 90; i++) { S.invul = 1e9; g.upd(1 / 60); }
  const B = {}; window.__avatarModel.traverse(o => { if (o.isBone) B[o.name] = o; });
  const snap = () => Object.fromEntries(Object.entries(B).map(([k, o]) => [k, o.quaternion.toArray().map(v => +v.toFixed(3))]));
  const s1 = snap();
  for (let i = 0; i < 24; i++) { S.invul = 1e9; g.upd(1 / 60); }
  const s2 = snap();
  const moved = {}; for (const k in s1) { let d = 0; for (let i = 0; i < 4; i++) d = Math.max(d, Math.abs(s1[k][i] - s2[k][i])); if (d > 0.002) moved[k] = +d.toFixed(3); }
  out.bonesMoved = Object.keys(moved).length; out.top = Object.entries(moved).sort((a, b) => b[1] - a[1]).slice(0, 8);
  out.stillPrefixed = Object.keys(B).filter(k => /mixamorig/.test(k)).length;
  out.bones = Object.keys(B).length;
  S.pu.boostT = 0; S.pu.shield = 0; S.invul = 0; g.upd(1 / 60); g.render();
  return out;
});
await p.screenshot({ path: '/downloads/rider_anim_A.png' });
await p.evaluate(() => { const g = __g, S = g.S; for (let i = 0; i < 30; i++) { S.invul = 1e9; g.upd(1 / 60); } g.render(); });
await p.screenshot({ path: '/downloads/rider_anim_B.png' });
console.log(JSON.stringify(r));
await b.close(); process.exit(0);
