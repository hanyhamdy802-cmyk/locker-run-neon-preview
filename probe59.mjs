import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
p.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 300)));
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 90000 }).catch(() => {});
const a = await p.evaluate(() => ({ av: window.__avatar, anim: window.__anim }));
console.log('AVATAR', JSON.stringify(a));
const r = await p.evaluate(() => {
  const g = __g, S = g.S, out = {};
  let bone = null; window.__avatarModel.traverse(o => { if (o.isBone && !bone) bone = o; });
  const q1 = bone ? bone.quaternion.clone() : null;
  g.startRun(7, 0); S.run = true;
  let t = 0; const marks = {}; let fov0 = null, sl0 = null;
  for (let i = 0; i < 140; i++) {
    S.invul = 1e9; g.upd(1 / 60); t += 1 / 60;
    if (i === 0) { fov0 = +(g.camera ? g.camera.fov : NaN); sl0 = +(window.__slines ? window.__slines.style.opacity : NaN); }
    for (const m of [0.5, 1.0, 2.0]) if (marks[m] === undefined && t >= m - 1e-9) marks[m] = +S.speed.toFixed(2);
  }
  out.marks = marks; out.fovLaunch = +fov0.toFixed(1); out.slinesLaunch = sl0;
  const q2 = bone ? bone.quaternion.clone() : null;
  out.boneMoved = q1 && q2 ? +q1.angleTo(q2).toFixed(4) : null; out.bone = bone ? bone.name : null;
  out.mixerTime = +(window.__rider && window.__rider.mixer ? window.__rider.mixer.time : -1).toFixed(3);
  const LV = [0, 1000, 2500, 5000, 8000, 12000], END = 15000;
  const p70 = [], p100 = [], secs = [];
  for (let lv = 0; lv < 6; lv++) { const aa = LV[lv], z = lv < 5 ? LV[lv + 1] : END;
    p70.push(+g.speedAt(aa + (z - aa) * .7).toFixed(1)); p100.push(+g.speedAt(z - .5).toFixed(1));
    let tt = 0; for (let s = aa; s < z; s += 5) tt += 5 / g.speedAt(s + 2.5); secs.push(+tt.toFixed(1)); }
  out.p70 = p70; out.p100 = p100; out.levelSeconds = secs; out.totalSeconds = +secs.reduce((a, b) => a + b, 0).toFixed(1);
  return out;
});
console.log('MEAS', JSON.stringify(r));
await p.screenshot({ path: '/downloads/rider_spec_L1.png' });
await b.close(); process.exit(0);
