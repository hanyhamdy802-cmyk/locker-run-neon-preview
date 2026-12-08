import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 120000 }).catch(() => {});
const r = await p.evaluate(() => {
  const g = __g, S = g.S, out = {};
  g.startRun(7, 0); S.run = true;
  let t = 0; const marks = {};
  for (let i = 0; i < 400; i++) {
    S.invul = 1e9; g.upd(1 / 60); t += 1 / 60;
    for (const m of [0.5, 1.0, 2.0]) if (marks[m] === undefined && t >= m - 1e-9) marks[m] = +S.speed.toFixed(2);
    if (t >= 2.0 + 1e-9) break;
  }
  out.marks = marks;
  // seconds per level + total, integrated from the build's own speedAt on 5 m steps
  const LV = [0, 1300, 3250, 6500, 10400, 15600];
  const secs = [], tops = [], steps = 5;
  for (let lv = 0; lv < 6; lv++) {
    let tt = 0, mx = 0;
    for (let s = LV[lv]; s < LV[lv + 1]; s += steps) { const v = g.speedAt(s + steps / 2); tt += steps / v; mx = Math.max(mx, v); }
    secs.push(+tt.toFixed(1)); tops.push(+mx.toFixed(1));
  }
  out.levelSeconds = secs; out.levelTop = tops; out.totalSeconds = +secs.reduce((a, b) => a + b, 0).toFixed(1);
  // live confirmation of the top speed in L1 and L6
  g.startRun(7, 0); S.run = true; g.advance(600); for (let i = 0; i < 60; i++) { S.invul = 1e9; g.upd(1 / 60); } out.liveL1 = +S.speed.toFixed(1);
  g.advance(13000); for (let i = 0; i < 120; i++) { S.invul = 1e9; g.upd(1 / 60); } out.liveL6 = +S.speed.toFixed(1); out.lvl = g.levelAt(S.dist ?? S.s);
  // frame time at level six, full 390x844 canvas
  const t0 = performance.now(); g.render(); out.renderMsL6 = +(performance.now() - t0).toFixed(0);
  out.calls = g.info ? g.info.calls : null; out.tris = g.info ? g.info.tris : null;
  S.pu.boostT = 0; S.pu.shield = 0; S.invul = 0;
  return out;
});
await p.screenshot({ path: '/downloads/rider_speed_L1_4545f04.png' });
console.log(JSON.stringify(r));
await b.close(); process.exit(0);
