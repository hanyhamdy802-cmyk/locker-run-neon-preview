import { open } from './lib.mjs';
const { b, p } = await open();
const r = await p.evaluate(() => {
  const g = __g, S = g.S;
  g.startRun(100, 0); S.run = true;
  const log = []; let called = 0;
  for (let i = 0; i < 30 * 120 && !S.over; i++) {
    const ob = g.entities().filter(e => !['coin', 'pu'].includes(e.type) && e.s > S.s - 1 && e.s - S.s < 40 && e.m.visible);
    const bars = ob.filter(e => e.type === 'bar').sort((a, b) => a.s - b.s);
    const bar = bars.filter(e => e.lane === S.lane)[0];
    if (bar && bar.s - S.s < 12) log.push({ i, d: +(bar.s - S.s).toFixed(2), lane: S.lane, barLane: bar.lane, slide: +S.slide.toFixed(2), cd: +S.slideCd.toFixed(2), y: +S.y.toFixed(2) });
    if (bar && bar.s - S.s < 10 && S.slideCd <= 0) { g.act.down(); called++; }
    g.upd(1 / 30);
  }
  return { called, over: S.over, s: Math.round(S.s), log: log.slice(0, 24) };
});
console.log(JSON.stringify(r, null, 1));
await b.close();
