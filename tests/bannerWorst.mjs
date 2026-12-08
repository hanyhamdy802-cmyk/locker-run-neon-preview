// Banner must never cover the drivable road while the player is moving (feel review 21:21).
// At every level change (the banner fires mid-run) we step 120 frames incl. two jumps and measure,
// each frame, what share of projected road-surface points fall inside the banner rect, and the
// vertical gap between the banner's bottom edge and the highest visible road pixel.
import { open, save, row } from './lib.mjs';
const { b, p } = await open({ w: 360, h: 640 });
const out = await p.evaluate(async () => {
  const g = __g, S = g.S, cam = g.camera, LV = [0, 1000, 2500, 5000, 8000, 12000];
  const bn = document.getElementById('banner'), st = document.getElementById('stage').getBoundingClientRect();
  const res = [];
  for (const seed of [7, 11, 23]) for (let lv = 0; lv < 6; lv++) {
    g.startRun(seed); S.run = true; S.invul = 1e9;
    S.s = Math.max(0, LV[lv] - 3); g.ensure(S.s); for (let i = 0; i < 4; i++) g.upd(1 / 60);
    let fired = false; for (let i = 0; i < 240 && !fired; i++) { S.invul = 1e9; g.upd(1 / 60); if (bn.classList.contains('show')) fired = true; }
    let worst = 0, minGap = 1e9, minTop = 1e9, maxBottom = 0;
    for (let i = 0; i < 120; i++) {
      S.invul = 1e9; if (i === 20 || i === 80) S.jump = 1; g.upd(1 / 60); g.render();
      const rc = bn.getBoundingClientRect(); minTop = Math.min(minTop, rc.top - st.top); maxBottom = Math.max(maxBottom, rc.bottom - st.top);
      const pts = [];
      for (let s = S.s + 2; s < S.s + 120; s += 5) { const f = g.sample(s); for (const x of [-4.2, 0, 4.2]) { const v = f.p.clone().addScaledVector(f.R, x).project(cam); if (v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1) pts.push([(v.x + 1) / 2 * st.width + st.left, (1 - v.y) / 2 * st.height + st.top]); } }
      if (!pts.length) continue;
      const inb = pts.filter(q => q[0] >= rc.left && q[0] <= rc.right && q[1] >= rc.top && q[1] <= rc.bottom).length;
      worst = Math.max(worst, inb / pts.length); minGap = Math.min(minGap, Math.min(...pts.map(q => q[1])) - rc.bottom);
    }
    res.push({ seed, level: lv + 1, fired, worstPct: +(worst * 100).toFixed(2), minGapPx: +minGap.toFixed(1), bannerTop: +minTop.toFixed(1), bannerBottom: +maxBottom.toFixed(1) });
  }
  return { res, screen: [st.width, st.height] };
});
const rows = out.res.map(r => row('bannerTests', `s${r.seed}_L${r.level}`, 'banner covers 0% of visible road samples while running', `worst ${r.worstPct}%, gap above road ${r.minGapPx}px, banner band ${r.bannerTop}-${r.bannerBottom} of ${out.screen[1]}`, r.fired && r.worstPct === 0 && r.minGapPx >= 0, `seed ${r.seed} level ${r.level} change, 120 frames incl 2 jumps`));
rows.push(row('bannerTests', 'banner_roadCoverage', 'banner covers 0% of visible road samples while running', `worst ${Math.max(...out.res.map(r => r.worstPct))}% over ${out.res.length} level changes (3 seeds x 6 levels); min gap ${Math.min(...out.res.map(r => r.minGapPx))}px`, out.res.every(r => r.fired && r.worstPct === 0 && r.minGapPx >= 0), 'banner re-placed above the road every frame (placeBanner)'));
save('bannerTests', rows); await b.close();
