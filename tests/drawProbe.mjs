// drawProbe: draw calls at the L6 start over time (is the 155 a first-frames artifact or steady state?)
import { open } from './lib.mjs';
const { b, p } = await open();
const r = await p.evaluate(async () => {
  const g = __g, S = g.S; const out = [];
  g.startRun(7, 12005); S.run = true; g.upd(1 / 60); g.render();
  const samples = [];
  for (let i = 0; i < 900; i++) {
    g.upd(1 / 60);
    if (i % 60 === 0) { g.render(); samples.push({ t: +(i / 60).toFixed(1), s: Math.round(S.s), calls: g.renderer.info.render.calls, tris: g.renderer.info.render.triangles, chunks: g.chunks().length }); }
  }
  out.push(...samples);
  return out;
});
console.log(JSON.stringify(r));
await b.close();
