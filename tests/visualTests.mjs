// visualTests (p.27): 4 views per module kind (entry, exit, inside curve side, outside curve side). Capture is automated; the checklist review is manual.
import { open, save, row } from './lib.mjs';
const kinds = ['straight', 'curve', 'hill', 'esse', 'ramp', 'sweeper', 'spiral', 'loop'];
const { b, p } = await open({ w: 360, h: 640 }); const R = [];
for (const kd of kinds) {
  const info = await p.evaluate((kd) => { const g = __g; let found = null; for (let seed = 1; seed < 80 && !found; seed++) { const { pts } = g.trackChain(seed, 160); for (let i = 120; i < pts.length - 80; i++) if (pts[i].kind === kd && pts[i + 8].kind === kd) { let e = i; while (pts[e + 1] && pts[e + 1].kind === kd) e++; found = { seed, i, e }; break; } } return found; }, kd);
  if (!info) { R.push(row('visualTests', kd, '4 screenshots captured', 'module-not-found', false)); continue; }
  const views = ['entry', 'exit', 'inside', 'outside'];
  for (const v of views) {
    await p.evaluate(([info, v]) => { const g = __g, S = g.S; g.startRun(info.seed, Math.max(0, info.i * 2 - 40)); const _bn = document.getElementById('banner'); _bn.classList.remove('show'); _bn.style.visibility = 'hidden'; for (const o of g.entities()) if (!['coin', 'pu'].includes(o.type)) o.s = -1e4; S.invul = 99;
      const pts = g.pts(); const mid = Math.floor((info.i + info.e) / 2); const sideSign = Math.sign(pts[mid].k) || 1;
      if (v === 'entry') { S.s = info.i * 2 - 6; for (let i = 0; i < 240; i++) { S.invul = 99; g.upd(1 / 60); } }
      else if (v === 'exit') { S.s = Math.min(info.e * 2, pts.length * 2 - 60); g.ensure(S.s); for (let i = 0; i < 240; i++) { S.invul = 99; g.upd(1 / 60); } }
      else { S.s = mid * 2; g.ensure(S.s); for (let i = 0; i < 3; i++) g.upd(1 / 30); const f = pts[mid]; const dir = v === 'inside' ? sideSign : -sideSign; const THREE = g.THREE; const pos = f.p.clone().addScaledVector(f.R, -dir * 26).addScaledVector(f.U, 8).addScaledVector(f.F, -14); g.camera.position.copy(pos); g.camera.up.copy(f.U); g.camera.lookAt(f.p.clone().addScaledVector(f.F, 10)); g.camera.updateMatrixWorld(); }
    }, [info, v]);
    await p.evaluate((v) => { if (v === 'entry' || v === 'exit') __g.step(1 / 30); else __g.render(); }, v);
    await p.screenshot({ path: `reports/visual/${kd}_${v}.png` }); }
  R.push(row('visualTests', kd + '_4views', '4 screenshots (entry, exit, inside, outside)', `captured seed ${info.seed}, run ${info.i * 2}-${info.e * 2} m`, null, 'MANUAL: review checklist (gaps, floating supports, textures, obstacle colours) not automated'));
}
save('visualTests', R); await b.close();
