// MUST #1 (p8): physics must be delta-time based. Same scripted input at 30 / 60 / 120 Hz (and a jittery 30-90 Hz mix), compare jump distance, apex, airtime, landing position, lane change and slide. args: level
import { open, save, row } from './lib.mjs';
const L = +process.argv[2] || 3; const LV = [0, 1000, 2500, 5000, 8000, 12000];
const { b, p } = await open(); const t0 = Date.now();
const res = await p.evaluate(([L, LV]) => { const g = __g, S = g.S, out = {};
  const run = (name, dts) => { g.startRun(31, LV[L - 1] + (L > 1 ? 5 : 0)); S.invul = 999; for (const o of g.entities()) if (!['coin', 'pu'].includes(o.type)) o.s = -1e4;
    let t = 0, k = 0, jumped = false, left = false, slid = false, tk = null, ld = null, apex = 0, tTake = null, tLand = null, sTake = null, sLand = null, xAt = null, slideEnd = null, slideStart = null; const T = 5;
    while (t < T - 1e-9) { const dt = dts(k++); if (!jumped && t >= .5 - 1e-9) { g.act.jump(); jumped = true; } if (!left && t >= 2 - 1e-9) { g.act.left(); left = true; } if (!slid && t >= 3.5 - 1e-9) { g.act.down(); slid = true; }
      g.upd(dt); t += dt; for (const o of g.entities()) if (!['coin', 'pu'].includes(o.type)) o.s = -1e4;
      if (S.y > .05 && tTake === null) { tTake = t; sTake = S.s; } if (S.y > apex) apex = S.y; if (tTake !== null && tLand === null && S.y <= .0001 && t > tTake + .1) { tLand = t; sLand = S.s; }
      if (xAt === null && t >= 2.3 - 1e-9) xAt = S.x; if (S.slide > 0 && slideStart === null) slideStart = t; if (slideStart !== null && slideEnd === null && S.slide <= 0) slideEnd = t; }
    out[name] = { jumpDistM: sLand - sTake, apexM: apex, airtimeS: tLand - tTake, takeoffS: sTake, landS: sLand, xAfterLaneChange: xAt, slideS: slideEnd === null ? null : slideEnd - slideStart, finalS: S.s, finalSpeed: S.speed }; };
  run('hz30', () => 1 / 30); run('hz60', () => 1 / 60); run('hz120', () => 1 / 120); run('hz240', () => 1 / 240); let seq = [1 / 30, 1 / 60, 1 / 90, 1 / 45, 1 / 120, 1 / 60]; run('jitter', k => seq[k % seq.length]);
  return out; }, [L, LV]);
const R = []; const ref = res.hz120; const names = ['hz30', 'hz60', 'hz240', 'jitter'];
const rel = (a, b2) => b2 ? Math.abs(a - b2) / Math.abs(b2) * 100 : 0;
for (const [key, tol, unit] of [['apexM', 2, '%']]) {
  const worst = Math.max(...names.map(n => rel(res[n][key], ref[key]))); const wn = names.find(n => rel(res[n][key], ref[key]) === worst);
  R.push(row('dtTests', `L${L}_${key}_frameRateIndependence`, `within ${tol}% of the 120 Hz run for 30/60/240 Hz and a jittery 30-90 Hz mix`, `worst ${worst.toFixed(2)}% (${wn}); values ${['hz30', 'hz60', 'hz120', 'hz240', 'jitter'].map(n => n + '=' + res[n][key]?.toFixed(3)).join(' ')}`, worst <= tol)); }
const dAir = Math.max(...names.map(n => Math.abs(res[n].airtimeS - ref.airtimeS))), dDist = Math.max(...names.map(n => Math.abs(res[n].jumpDistM - ref.jumpDistM))), spd = ref.finalSpeed;
R.push(row('dtTests', `L${L}_airtime_frameRateIndependence`, 'within 1 frame at 30 Hz (0.034 s) of the 120 Hz run; take-off and landing are detected per frame, so one frame is the measurement floor', `worst ${dAir.toFixed(3)} s; ${['hz30', 'hz60', 'hz120', 'hz240', 'jitter'].map(n => n + '=' + res[n].airtimeS.toFixed(3)).join(' ')}`, dAir <= .0345));
R.push(row('dtTests', `L${L}_jumpDistance_frameRateIndependence`, `within 1 frame at 30 Hz at speed ${spd.toFixed(1)} m/s (${(spd / 30).toFixed(2)} m) of the 120 Hz run`, `worst ${dDist.toFixed(3)} m; ${['hz30', 'hz60', 'hz120', 'hz240', 'jitter'].map(n => n + '=' + res[n].jumpDistM.toFixed(3)).join(' ')}`, dDist <= spd / 30 + .01));
for (const key of ['landS', 'finalS']) { const w = Math.max(...names.map(n => Math.abs(res[n][key] - ref[key]))); R.push(row('dtTests', `L${L}_${key}_frameRateIndependence`, `within 1 frame at 30 Hz of travel (${(spd / 30).toFixed(2)} m) of the 120 Hz run`, `worst ${w.toFixed(3)} m; ${['hz30', 'hz60', 'hz120', 'hz240', 'jitter'].map(n => n + '=' + res[n][key].toFixed(3)).join(' ')}`, w <= spd / 30 + .01)); }
const dx = Math.max(...names.map(n => Math.abs(res[n].xAfterLaneChange - ref.xAfterLaneChange)));
R.push(row('dtTests', `L${L}_laneChangeX_at_0.3s`, 'within 0.05 m of 120 Hz', `worst ${dx.toFixed(3)} m; ${['hz30', 'hz60', 'hz120', 'hz240', 'jitter'].map(n => n + '=' + res[n].xAfterLaneChange.toFixed(3)).join(' ')}`, dx <= .05));
const ds = Math.max(...names.map(n => Math.abs((res[n].slideS ?? 0) - (ref.slideS ?? 0))));
R.push(row('dtTests', `L${L}_slideDuration`, 'within 1 frame at 30 Hz (0.034 s) of 120 Hz', `worst ${ds.toFixed(3)} s; ${['hz30', 'hz60', 'hz120', 'hz240', 'jitter'].map(n => n + '=' + (res[n].slideS ?? 'null')).join(' ')}`, ds <= .034));
const C = await p.evaluate(() => ({ v: __g.GameConfig.jumpVelocity, g: __g.GameConfig.gravity })); const apexSpec = C.v * C.v / (2 * C.g), airSpec = 2 * C.v / C.g;
R.push(row('dtTests', 'package_jumpApex_2.00m_airtime_0.76s', 'p20: apex 2.00 m (+-0.005), airtime 0.76 s (+-0.002), from the configured v0 and g', `v0=${C.v} m/s g=${C.g} m/s2 -> apex ${apexSpec.toFixed(4)} m, airtime ${airSpec.toFixed(4)} s; measured apex at 120 Hz ${ref.apexM.toFixed(4)} m`, Math.abs(apexSpec - 2) <= .005 && Math.abs(airSpec - .76) <= .002 && Math.abs(ref.apexM - 2) <= .02));
save(`dtTests_L${L}`, R, { runs: res, ms: Date.now() - t0 }); await b.close();
