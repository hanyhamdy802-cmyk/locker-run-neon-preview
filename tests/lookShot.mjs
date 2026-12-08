// lookShot: one still of a level at 1080x1920 for visual review. args: OUTPATH LEVEL [SEEK_M] [FRAMES]
import { open } from './lib.mjs';
const OUT = process.argv[2] || '/downloads/look.png', L = +process.argv[3] || 1, SEEK = +(process.argv[4] || 0), FR = +(process.argv[5] || 40);
const LV = [0, 1000, 2500, 5000, 8000, 12000];
const { b, p } = await open({ w: 1080, h: 1920 });
await p.evaluate(([at, fr]) => {
  const g = __g, S = g.S; g.startRun(7, at); S.run = true; S.invul = 999;
  const bn = document.getElementById('banner'); bn.classList.remove('show'); bn.style.visibility = 'hidden';
  for (let i = 0; i < fr; i++) { S.invul = 999; g.upd(1 / 60); g.upd(1 / 60); }
  g.render();
}, [LV[L - 1] + (L > 1 ? 5 : 0) + SEEK, FR]);
await p.screenshot({ path: OUT, type: 'jpeg', quality: 95 });
console.log('saved', OUT);
await b.close();
