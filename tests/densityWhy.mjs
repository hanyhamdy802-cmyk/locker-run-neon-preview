import { open } from './lib.mjs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.waitForFunction(() => window.__avatar, { timeout: 90000 });
for (const at of [1500, 3000, 5600, 8600, 12500]) {
  const r = await p.evaluate(([at]) => {
    const g = __g, S = g.S; g.startRun(7, at); S.run = true;
    for (let i = 0; i < 30; i++) { S.invul = 999; g.upd(1 / 60); }
    const es = g.entities().filter(e => e.type !== 'coin' && e.type !== 'pu' && e.m.parent);
    const near = es.filter(e => e.s > S.s - 5 && e.s < S.s + 95).map(e => ({ k: e.kind || e.type, d: +(e.s - S.s).toFixed(1), lane: e.lane })).sort((a, b) => a.d - b.d);
    return { lv: S.level + 1, gapFilled: g.gateStats.gapFilled || 0, spacingRemoved: g.gateStats.spacingRemoved || 0, sightRemoved: g.gateStats.removed || 0, list: near };
  }, [at]);
  console.log(JSON.stringify(r));
}
await b.close();
