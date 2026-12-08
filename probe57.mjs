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
  out.marks = marks; out.launchMul = +S.mul.toFixed(3);
  const LV = [0, 1280, 3200, 6400, 10240, 15360], END = 19200;
  const secs = [], tops = [], live = [], steps = 5;
  for (let lv = 0; lv < 6; lv++) {
    const a = LV[lv], z = lv < 5 ? LV[lv + 1] : END;
    let tt = 0, mx = 0;
    for (let s = a; s < z; s += steps) { const v = g.speedAt(s + steps / 2); tt += steps / v; mx = Math.max(mx, v); }
    secs.push(+tt.toFixed(1)); tops.push(+mx.toFixed(1));
  }
  out.levelSeconds = secs; out.levelTop = tops; out.totalSeconds = +secs.reduce((a, b) => a + b, 0).toFixed(1);
  // live samples: middle of each level
  g.startRun(7, 0); S.run = true;
  for (let lv = 0; lv < 6; lv++) {
    const mid = (LV[lv] + (lv < 5 ? LV[lv + 1] : END)) / 2;
    g.advance(Math.max(0, mid - (S.dist ?? 0))); for (let i = 0; i < 90; i++) { S.invul = 1e9; g.upd(1 / 60); }
    live.push({ lvl: g.levelAt(S.dist ?? 0) + 1, dist: Math.round(S.dist ?? 0), v: +S.speed.toFixed(1) });
  }
  out.live = live;
  // frame time in L6 at full 390x844
  g.advance(Math.max(0, 17000 - (S.dist ?? 0))); for (let i = 0; i < 120; i++) { S.invul = 1e9; g.upd(1 / 60); }
  out.l6 = { dist: Math.round(S.dist ?? 0), v: +S.speed.toFixed(1) };
  const t0 = performance.now(); g.render(); out.renderMsL6 = +(performance.now() - t0).toFixed(0);
  out.calls = g.info?.calls ?? null; out.tris = g.info?.tris ?? null;
  S.pu.boostT = 0; S.pu.shield = 0; S.invul = 0; g.upd(1 / 60);
  return out;
});
await p.screenshot({ path: '/downloads/rider_speed_L1_spec.png' });
console.log(JSON.stringify(r));
await b.close(); process.exit(0);
