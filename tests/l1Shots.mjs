// l1Shots: L1 approval stills at 1080x1920, chosen where props are visible. args: OUTPREFIX [MAXSHOTS]
import { open } from './lib.mjs';
const OUT = process.argv[2] || '/downloads/L1';
const MAX = +process.argv[3] || 4;
const t0 = Date.now();
const { b, p } = await open({ w: 1080, h: 1920 });
console.log('open ms', Date.now() - t0, 'flush');
const cands = await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 0); S.run = true; S.invul = 999;
  const bn = document.getElementById('banner'); if (bn) { bn.classList.remove('show'); bn.style.visibility = 'hidden'; }
  const out = []; const seen = {};
  for (let i = 0; i < 60 * 90; i++) {
    S.invul = 999; g.upd(1 / 60);
    const near = g.entities().filter(e => e.type !== 'coin' && e.type !== 'pu' && e.m && e.m.visible && (e.s - S.s) > 8 && (e.s - S.s) < 24);
    if (!near.length) continue;
    const ts = [...new Set(near.map(e => e.type))].sort().join('+');
    if ((seen[ts] || 0) >= 1) continue;
    if (out.length && Math.round(S.s) - out[out.length - 1].s < 100) continue;
    seen[ts] = (seen[ts] || 0) + 1;
    out.push({ s: Math.round(S.s), types: ts, near: near.map(e => e.type + '@' + Math.round(e.s - S.s)).join(' ') });
    if (out.length >= 6) break;
  }
  return out;
});
console.log('cands', JSON.stringify(cands), 'flush');
const picks = [{ s: 0, types: 'start' }, ...cands].slice(0, MAX);
let i = 0;
for (const c of picks) {
  i++;
  const path = `${OUT}_s${c.s}_${c.types.replace(/\+/g, '-')}.jpg`;
  const st = Date.now();
  await p.evaluate(([at]) => {
    const g = __g, S = g.S; g.startRun(7, at); S.run = true; S.invul = 999;
    const bn = document.getElementById('banner'); if (bn) { bn.classList.remove('show'); bn.style.visibility = 'hidden'; }
    for (let i = 0; i < 50; i++) { S.invul = 999; g.upd(1 / 60); }
    S.invul = 0; g.upd(1 / 1000); g.render();
  }, [c.s]);
  await p.screenshot({ path, type: 'jpeg', quality: 95 });
  console.log('shot', i, path, 'ms', Date.now() - st, 'flush');
}
await b.close();
console.log('done ms', Date.now() - t0);
