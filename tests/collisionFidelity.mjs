import { open } from './lib.mjs';
const { b, p } = await open({ w: 600, h: 900 });
try { await p.waitForFunction(() => window.__g, { timeout: 60000 }); } catch (e) { console.log('NOG'); }
const out = await p.evaluate(() => {
  const g = __g, T = g.THREE, S = g.S;
  const res = { runs: [], meshVsLogical: [] };
  g.startRun(7, 12); S.run = true; for (let i = 0; i < 60; i++) { S.invul = 999; g.upd(1 / 60); }
  for (const e of g.entities()) { if (e.type === 'coin' || e.type === 'pu' || e.type === 'mover' || !e.m.parent || e.s < 0) continue;
    const w = new T.Vector3(); e.m.getWorldPosition(w); const f = g.sample(e.s);
    const d = w.clone().sub(f.p); const along = d.dot(f.F); const lateral = d.dot(f.R);
    res.meshVsLogical.push({ type: e.type, s: +e.s.toFixed(1), alongM: +along.toFixed(3), lateralM: +(lateral - (e.type === 'mover' ? 0 : e.lane * 3.2)).toFixed(3) }); }
  for (let trial = 0; trial < 3; trial++) {
    g.startRun(7 + trial, 12); S.run = true; S.invul = 0;
    for (let i = 0; i < 30; i++) g.upd(1 / 60);
    const cand = g.entities().filter(e => (e.type === 'block') && e.m.parent && e.s > S.s + 3).sort((a, b) => a.s - b.s)[0];
    if (!cand) { res.runs.push({ trial, none: true }); continue; }
    S.lane = cand.lane; S.x = cand.lane * 3.2; S.lt = 1e9;
    let guard = 0; while (guard++ < 2000 && !S.over) g.upd(1 / 60);
    res.runs.push({ trial, obsS: +cand.s.toFixed(2), obsH: cand.h, crashS: +S.s.toFixed(2), deltaM: +(S.s - cand.s).toFixed(2), over: S.over, frames: guard });
  }
  res.poolDup = g.gateStats.poolDup || 0; res.posFixed = g.gateStats.posFixed || 0; res.snapped = g.gateStats.snapped || 0; return res;
});
console.log('RUNS', JSON.stringify(out.runs));
const m = out.meshVsLogical; const maxA = Math.max(...m.map(x => Math.abs(x.alongM))); const maxL = Math.max(...m.map(x => Math.abs(x.lateralM)));
const first = res.meshVsLogical.slice(0, 26); const maxA1 = Math.max(...first.map(x=>Math.abs(x.alongM))); const maxL1 = Math.max(...first.map(x=>Math.abs(x.lateralM))); console.log('SINGLE_RUN n=' + first.length + ' maxAlong=' + maxA1.toFixed(3) + ' maxLateral=' + maxL1.toFixed(3));
const worst = m.slice().sort((a,b)=>Math.abs(b.alongM)-Math.abs(a.alongM)).slice(0,4); console.log('POOLDUP', out.poolDup, 'POSFIXED', out.posFixed, 'SNAPPED', out.snapped); console.log('WORST', JSON.stringify(worst)); console.log('MESH_VS_LOGICAL n=' + m.length + ' maxAlongM=' + maxA.toFixed(3) + ' maxLateralM=' + maxL.toFixed(3));
await b.close();
