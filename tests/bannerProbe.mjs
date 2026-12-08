import { open } from './lib.mjs';
const { b, p } = await open({ w: 360, h: 640 });
const r = await p.evaluate(async () => { const g = __g, S = g.S, cam = g.camera; g.startRun(7); S.run = true; for (let i = 0; i < 120; i++) { S.invul = 1e9; g.upd(1 / 60); } g.render();
  const bn = document.getElementById('banner'); bn.innerHTML = '<div class="b1">START ZONE</div><div class="b2">منطقة البداية</div>'; bn.classList.remove('show'); void bn.offsetWidth; bn.classList.add('show');
  const cs = getComputedStyle(bn); const anim = cs.animationDuration, topPct = cs.top; await new Promise(r => setTimeout(r, 300));
  const rc = bn.getBoundingClientRect(), st = document.getElementById('stage').getBoundingClientRect(); const W = st.width, H = st.height; const pts = [];
  for (let s = S.s; s < S.s + 140; s += 4) { const f = g.sample(s); for (const x of [-4.2, 0, 4.2]) { const v = f.p.clone().addScaledVector(f.R, x).project(cam); if (v.z < 1 && Math.abs(v.x) <= 1.05 && Math.abs(v.y) <= 1.05) { const px = (v.x + 1) / 2 * W + st.left, py = (1 - v.y) / 2 * H + st.top; pts.push([Math.round(px), Math.round(py), Math.round(s - S.s)]); } } }
  const ys = pts.map(q => q[1]); const inb = pts.filter(q => q[0] >= rc.left && q[0] <= rc.right && q[1] >= rc.top && q[1] <= rc.bottom);
  // overlay dots
  for (const q of pts) { const d = document.createElement('div'); d.style.cssText = `position:fixed;left:${q[0] - 2}px;top:${q[1] - 2}px;width:4px;height:4px;background:#0f0;z-index:99;border-radius:2px`; document.body.appendChild(d); }
  return { anim, topPct, rect: [rc.left, rc.top, rc.right, rc.bottom].map(Math.round), W, H, n: pts.length, yMin: Math.min(...ys), yMax: Math.max(...ys), inBanner: inb.length, sample: pts.slice(0, 12), bannerRectCss: [cs.top, cs.left, cs.right, cs.height, cs.opacity, cs.backgroundColor] }; });
console.log(JSON.stringify(r));
await p.screenshot({ path: '/downloads/banner_probe_dots_seed7_s120m.png' }); await b.close();
