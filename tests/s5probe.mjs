// s5probe: where does the retain-behind dip happen when a run starts mid-track (the Continue path)?
import { open } from './lib.mjs';
const { b, p } = await open();
const r = await p.evaluate(() => {
  const g = __g, S = g.S, CHUNKM = g.CHUNK * 2;
  const out = [];
  for (const atS of [4605, 9505, 0]) {
    g.startRun(7, atS); S.run = true;
    let worst = { behind: 1e9, frame: -1, s: 0 }, first30 = [];
    for (let i = 0; i < 300; i++) {
      g.upd(1 / 60);
      const cis = g.chunks().map(c => c.ci);
      const behind = S.s - Math.min(...cis) * CHUNKM;
      if (behind < worst.behind) worst = { behind: +behind.toFixed(1), frame: i, s: +S.s.toFixed(1) };
      if (i < 6) first30.push(+behind.toFixed(1));
    }
    out.push({ startS: atS, worst, first6: first30, chunks: g.chunks().length });
  }
  return out;
});
console.log(JSON.stringify(r, null, 1));
await b.close();
