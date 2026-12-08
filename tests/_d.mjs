import { open } from './lib.mjs';
const { b, p } = await open();
console.log(JSON.stringify(await p.evaluate(() => { const g = __g, S = g.S; g.startRun(7); S.run = true; for (let i = 0; i < 600; i++) { S.invul = 1e9; S.over = false; g.upd(1 / 60); }
 const e = g.entities().find(e => ['block', 'wall'].includes(e.type) && e.s > S.s + 150 && e.s > 200); const P = g.pts(); const D = g.speedAt(e.s) * 1.2 + 1.5; const out = { s: e.s, D, sc: e.s - D - 7.5, len: P.length, j0: Math.floor((e.s - 20) / 2), pj: P[Math.floor((e.s - 20) / 2)].s, type: e.type, lane: e.lane, h: e.h };
 const j0 = out.j0; for (let j = j0 - 3; j <= j0 + 3; j++) P[j].p.addScaledVector(P[j].U, 40); out.during = g.sightOK(e); return out; })));
await b.close();
