// levelProbe: boot warm-up cost per level, first play render, and the frame time at each level transition (software GL).
import { open } from './lib.mjs';
const { b, p } = await open();
const r = await p.evaluate(async () => {
  const g = __g, S = g.S, LVSTART = [0, 1000, 2500, 5000, 8000, 12000];
  const perf = g.perf();
  const out = { warmupMs: perf.warmupMs, warmupLevels: perf.warmupLevels, boot: { track: perf.track, warmup: perf.warmup } };
  // first play render at s=0
  g.startRun(7); S.run = true;
  let t0 = performance.now(); g.render(); out.firstRenderS0 = +(performance.now() - t0).toFixed(1);
  // first render of a run resumed at each level start (the Continue path)
  out.resume = [];
  for (let lv = 0; lv < 6; lv++) {
    g.startRun(7, LVSTART[lv] + 5); S.run = true;
    t0 = performance.now(); g.render(); const first = +(performance.now() - t0).toFixed(1);
    let max = 0, at = 0; for (let i = 0; i < 120; i++) { const t1 = performance.now(); g.upd(1 / 60); g.render(); const d = performance.now() - t1; if (d > max) { max = d; at = i; } }
    const cis = g.chunks().map(c => c.ci); const behind = S.s - Math.min(...cis) * (g.CHUNK * 2);
    out.resume.push({ level: lv + 1, firstRender: first, maxFrame120: +max.toFixed(1), atFrame: at, behindM: +behind.toFixed(1) });
  }
  // live level transition: drive from just before level 2 into it
  g.startRun(7, 960); S.run = true; g.upd(1 / 60); g.render();
  let maxT = 0, atS = 0, lvl = S.level;
  for (let i = 0; i < 400; i++) { const t1 = performance.now(); g.upd(1 / 60); g.render(); const d = performance.now() - t1; if (S.level !== lvl) { lvl = S.level; } if (d > maxT) { maxT = d; atS = S.s; } }
  out.transitionL2 = { maxFrameMs: +maxT.toFixed(1), atS: +atS.toFixed(0), levelNow: S.level + 1 };
  return out;
});
console.log(JSON.stringify(r, null, 1));
await b.close();
