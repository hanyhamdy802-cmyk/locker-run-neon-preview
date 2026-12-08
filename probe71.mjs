import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 90000 }).catch(() => {});
const set = (patch) => p.evaluate(pc => { const g = __g, S = g.S;
  g.startRun(7, 0); S.run = true;
  for (let i = 0; i < 90; i++) { S.invul = 1e9; g.upd(1 / 60); }
  Object.assign(S, pc); S.pu.boostT = 0; S.pu.shield = 0; S.invul = 0;
  for (let i = 0; i < 40; i++) { S.invul = 0; Object.assign(S, pc); g.upd(1 / 60); }
  g.render(); return window.__rigPose; }, patch);
const cases = [['ride', {}], ['leanL', { leanHold: 1, leanDir: 1 }], ['leanR', { leanHold: 1, leanDir: -1 }],
  ['ollie', { y: 0.55, vy: 2 }], ['high', { y: 1.5, vy: 1 }], ['slide', { slide: 0.4 }]];
for (const [n, pc] of cases) { const got = await set(pc); await p.screenshot({ path: `/downloads/rig4_${n}.png` }); console.log(n, '->', got); }
const c = await p.evaluate(() => { const g = __g, R = window.__rig; R.setPose('crash'); R.snap(); g.render(); return 'crash'; });
await p.screenshot({ path: '/downloads/rig4_crash.png' }); console.log(c);
await b.close(); process.exit(0);
