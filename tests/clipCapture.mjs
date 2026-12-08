// clipCapture: one resumable 15 s gameplay clip per level, WITH the DOM HUD (CDP screenshot keeps the overlay).
// args: LEVEL SECS OUTDIR [W H FPS]
// The player is driven by the same steering rules as the v5 measuring bot (rendered obstacles only, horizon 1.937 s x
// speed, no lane change that cannot finish before the obstacle in the lane being left) with invul on as a safety net,
// so the clip shows real play: obstacles visible, the runner dodging, no death frame.
import { open } from "./lib.mjs";
import fs from "fs";
const L = +process.argv[2] || 1, SECS = +process.argv[3] || 15, OUT = process.argv[4] || `/downloads/clip_L${L}`;
const W = +process.argv[5] || 720, H = +process.argv[6] || 1280, FPS = +process.argv[7] || 30;
const LV = [0, 1000, 2500, 5000, 8000, 12000];
const at = LV[L - 1] + (L > 1 ? 5 : 0);
const total = Math.round(SECS * FPS);
fs.mkdirSync(OUT, { recursive: true });
const doneFile = `${OUT}/.done`;
if (fs.existsSync(doneFile)) { console.log("clip already done", OUT); process.exit(0); }
const { b, p } = await open({ w: W, h: H });
const t0 = Date.now();
let have = fs.readdirSync(OUT).filter(f => f.endsWith(".png")).length;
if (have > total) have = 0;
if (have === 0) fs.readdirSync(OUT).forEach(f => { if (f.endsWith(".png")) fs.unlinkSync(`${OUT}/${f}`); });
// fast-forward to the resume point in one go (sim only, no rendering), then continue frame by frame
await p.evaluate(([at, skip]) => {
  const g = __g, S = g.S; g.startRun(7, at); S.run = true; S.invul = 999;
  const bn = document.getElementById("banner"); bn.classList.remove("show"); bn.style.visibility = "hidden";
  const step = () => {
    const H = Math.max(1.937 * S.speed, 20);
    const ents = g.entities();
    const ob = ents.filter(e => !['coin', 'pu'].includes(e.type) && e.s > S.s - 1 && e.s - S.s < H && e.m.visible);
    const clear = { '-1': 1e9, '0': 1e9, '1': 1e9 };
    for (const e of ob) { const lanes = e.type === 'mover' ? [-1, 0] : (e.type === 'bar' ? [] : [e.lane]);
      for (const l of lanes) if (clear[l] !== undefined && e.s - S.s < clear[l]) clear[l] = e.s - S.s; }
    const bars = ob.filter(e => e.type === 'bar').sort((a, b) => a.s - b.s); const bar = bars[0];
    if (bar && (bar.s - S.s) / S.speed < 0.62 && S.slideCd <= 0) g.act.down();
    const mine = clear[S.lane], room = S.speed * 0.28 + 1.2;
    if (mine < H) {
      const cand = [-1, 0, 1].filter(l => l !== S.lane && clear[l] >= H).sort((a, b) => (Math.abs(a - S.lane) - Math.abs(b - S.lane)) || (clear[b] - clear[a]))[0];
      const blk = ob.filter(e => e.type === 'block' && e.lane === S.lane).sort((a, b) => a.s - b.s)[0];
      if (blk && S.y <= .05 && mine < room) g.act.jump();
      else if (cand !== undefined) { if (cand < S.lane) g.act.left(); else g.act.right(); }
      else { const best = [-1, 0, 1].sort((a, b) => clear[b] - clear[a])[0]; if (best !== S.lane) { if (best < S.lane) g.act.left(); else g.act.right(); } else if (mine < Math.max(7, S.speed * .32)) g.act.jump(); }
    }
    S.invul = 999; g.upd(1 / 60);
  };
  window.__clipStep = step;
  for (let k = 0; k < 30 + skip * 2; k++) step();
  g.render();
}, [at, have]);
let n = have;
while (n < total) {
  await p.evaluate(() => { const g = __g; window.__clipStep(); window.__clipStep(); g.render(); });
  await p.screenshot({ path: `${OUT}/f${String(n).padStart(5, "0")}.png` });
  n++;
  if (n % 20 === 0) console.log("frame", n, "/", total, "wall s", ((Date.now() - t0) / 1000).toFixed(0));
}
fs.writeFileSync(doneFile, String(n));
console.log("CLIP DONE", L, n, "frames, wall s", ((Date.now() - t0) / 1000).toFixed(0));
await b.close();
