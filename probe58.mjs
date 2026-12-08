import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 120000 }).catch(() => {});
const r = await p.evaluate(() => {
  const g = __g, S = g.S, out = {};
  out.avatar = window.__avatar; out.anim = window.__anim;
  let bone = null; window.__avatarModel.traverse(o => { if (o.isBone && /Spine01|Spine$/.test(o.name) && !bone) bone = o; });
  const q1 = bone ? bone.quaternion.clone() : null;
  g.startRun(7, 0); S.run = true;
  let t = 0; const marks = {}; let fov0 = null, sl0 = null;
  for (let i = 0; i < 400; i++) {
    S.invul = 1e9; g.upd(1 / 60); g.render(); t += 1 / 60;
    if (i === 0) { fov0 = +(g.camera ? g.camera.fov : (window.__cam ? __cam.fov : NaN)).toFixed(1); sl0 = +(window.__slines ? window.__slines.style.opacity : NaN); }
    for (const m of [0.5, 1.0, 2.0]) if (marks[m] === undefined && t >= m - 1e-9) marks[m] = +S.speed.toFixed(2);
    if (t >= 2.0 + 1e-9) break;
  }
  out.marks = marks; out.fovLaunch = fov0; out.slinesLaunch = sl0;
  const q2 = bone ? bone.quaternion.clone() : null;
  out.boneMoved = q1 && q2 ? +q1.angleTo(q2).toFixed(4) : null;
  out.mixerTime = +(window.__rider && window.__rider.mixer ? window.__rider.mixer.time : -1).toFixed(3);
  const LV = [0, 1000, 2500, 5000, 8000, 12000], END = 15000;
  const p70 = [], p100 = [], secs = [];
  for (let lv = 0; lv < 6; lv++) {
    const a = LV[lv], z = lv < 5 ? LV[lv + 1] : END;
    p70.push(+g.speedAt(a + (z - a) * .7).toFixed(1)); p100.push(+g.speedAt(z - .5).toFixed(1));
    let tt = 0; for (let s = a; s < z; s += 5) tt += 5 / g.speedAt(s + 2.5); secs.push(+tt.toFixed(1));
  }
  out.p70 = p70; out.p100 = p100; out.levelSeconds = secs; out.totalSeconds = +secs.reduce((a, b) => a + b, 0).toFixed(1);
  g.advance(Math.max(0, 14800 - (S.dist || 0))); for (let i = 0; i < 200; i++) { S.invul = 1e9; g.upd(1 / 60); } g.render();
  out.l6 = { v: +S.speed.toFixed(1), fov: +(g.camera ? g.camera.fov : (window.__cam ? __cam.fov : NaN)).toFixed(1), slines: +(window.__slines ? window.__slines.style.opacity : NaN) };
  const t0 = performance.now(); g.render(); out.renderMsL6 = +(performance.now() - t0).toFixed(0);
  return out;
});
await p.screenshot({ path: '/downloads/rider_spec_L1.png' });
console.log(JSON.stringify(r, null, 1));
await b.close(); process.exit(0);
