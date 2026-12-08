import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
p.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 200)));
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 90000 }).catch(() => {});
const info = await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 0); S.run = true;
  for (let i = 0; i < 150; i++) { S.invul = 1e9; g.upd(1 / 60); }
  S.pu.boostT = 0; S.pu.shield = 0; S.invul = 0; window.__rigPose = null; g.upd(1 / 60); g.render();
  const V3 = window.__avatarModel.position.constructor;
  const B = {}; window.__avatarModel.traverse(o => { if (o.isBone) B[o.name] = o; });
  const w = n => { const v = new V3(); B[n].getWorldPosition(v); return v; };
  const deck = window.__rider.board;
  // lowest sole vs deck top, world
  const lf = w('LeftFoot'), rf = w('RightFoot');
  const bTop = deck.position.y + 0.066 * deck.scale.x;
  return { av: window.__avatar, rigY: +window.__rider.rigRoot.position.y.toFixed(4), boardPos: deck.position.toArray().map(v => +v.toFixed(3)),
    boardScale: +deck.scale.x.toFixed(3), deckTopWorld: +bTop.toFixed(3), lfAnkleY: +lf.y.toFixed(3), rfAnkleY: +rf.y.toFixed(3) };
});
console.log('INFO', JSON.stringify(info));
await p.screenshot({ path: '/downloads/rig2_ride.png' });
await b.close(); process.exit(0);
