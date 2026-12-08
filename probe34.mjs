import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
const r = await p.evaluate(() => { const g = __g, S = g.S, cam = g.camera, out = [];
  const bounds = []; for (let lv = 1; lv <= 5; lv++) { let s = 0; while (s < 12000 && g.levelAt(s) !== lv) s += 2; bounds.push(s); }
  for (const s0 of bounds) {
    g.startRun(7, 0); g.advance(Math.max(0, s0 - 40));
    const rows = [];
    for (let k = 0; k < 60; k++) { S.invul = 1e9; g.upd(1/60); const f = g.sample(S.s); const camS = Math.max(0, S.s - 7.5); const fc = g.sample(camS); const d = cam.position.y - fc.p.y; if (k % 5 === 0 || d < 0.6) rows.push({ s: +S.s.toFixed(0), camMinusRoad: +d.toFixed(2) }); }
    const minD = Math.min(...rows.map(x => x.camMinusRoad));
    out.push({ boundary: s0, minCamMinusRoad: +minD.toFixed(2), worstRows: rows.filter(x => x.camMinusRoad < 0.8).slice(0, 4) });
  }
  return out; });
console.log(JSON.stringify(r));
await b.close(); process.exit(0);
