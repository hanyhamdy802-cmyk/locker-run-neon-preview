import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
p.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 400)));
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 90000 }).catch(() => {});
const a = await p.evaluate(() => ({ av: window.__avatar, err: window.__avatar && window.__avatar.err }));
console.log('AV', JSON.stringify(a).slice(0, 1200));
const r = await p.evaluate(() => {
  const g = __g, S = g.S;
  g.startRun(7, 0); S.run = true;
  for (let i = 0; i < 150; i++) { S.invul = 1e9; g.upd(1 / 60); }
  const R = window.__rig; const out = { pose: window.__rigPose, gapsRide: R ? R.gaps.ride : null };
  S.pu.boostT = 0; S.pu.shield = 0; S.invul = 0; g.upd(1 / 60); g.render();
  return out;
});
console.log('R', JSON.stringify(r));
await p.screenshot({ path: '/downloads/rig_ride.png' });
await b.close(); process.exit(0);
