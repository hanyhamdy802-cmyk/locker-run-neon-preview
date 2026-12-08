// bannerTests: does the level banner cover the road while running? Road = lane-edge points (+-4.2 m) of the next 120 m projected to the screen; covered % = share of on-screen road samples inside the banner rect. Banner on-screen time = CSS animation duration.
import { open, save, row } from './lib.mjs';
const { b, p } = await open({ w: 360, h: 640 });
const res = await p.evaluate(async () => { const g = __g, S = g.S, cam = g.camera; const out = []; const css = getComputedStyle(document.getElementById('banner'));
  for (const sd of [7, 11, 23]) { g.startRun(sd); S.run = true; for (let i = 0; i < 120; i++) { S.invul = 1e9; g.upd(1 / 60); } g.render();
    const bn = document.getElementById('banner'); bn.classList.add('show'); await new Promise(r => setTimeout(r, 400)); const rc = bn.getBoundingClientRect(), st = document.getElementById('stage').getBoundingClientRect(); const W = st.width, H = st.height;
    let on = 0, hid = 0; const V = g.THREE.Vector3; for (let s = S.s; s < S.s + 120; s += 2) { const f = g.sample(s); for (const x of [-4.2, -2.4, 0, 2.4, 4.2]) { const v = f.p.clone().addScaledVector(f.R, x).project(cam); if (v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1) { const px = (v.x + 1) / 2 * W + st.left, py = (1 - v.y) / 2 * H + st.top; on++; if (px >= rc.left && px <= rc.right && py >= rc.top && py <= rc.bottom) hid++; } } }
    out.push({ seed: sd, rect: [rc.left, rc.top, rc.right, rc.bottom].map(Math.round), screen: [Math.round(W), Math.round(H)], roadSamples: on, underBanner: hid, pct: on ? +(100 * hid / on).toFixed(1) : 0 }); bn.classList.remove('show'); }
  return { out, anim: css.animationDuration, top: css.top }; });
console.log(JSON.stringify(res));
const worst = Math.max(...res.out.map(o => o.pct));
const rows = [row('bannerTests', 'banner_roadCoverage', 'banner covers 0% of the visible road samples while running (feel review 21:21)', `worst ${worst}% over seeds ${res.out.map(o => o.seed + ':' + o.pct + '%').join(' ')}; banner rect ${JSON.stringify(res.out[0].rect)} of ${res.out[0].screen}; on screen ${res.anim} (shown at run start and every level change, so it appears while the player is moving)`, worst === 0)];
for (const r of rows) console.log(r.status, r.name, '|', r.worst); save('bannerTests', rows, {}); await b.close();
