import { open } from './lib.mjs';
const PRE = process.argv[2] || '/downloads/LV';
const LV = [0, 1000, 2500, 5000, 8000, 12000];
const LEVELS = (process.argv[3] || '1,2,3,4,5,6').split(',').map(Number);
const { b, p } = await open({ w: 1080, h: 1920 });
console.log('open done flush');
for (const L of LEVELS) {
  let at = LV[L - 1] + 120; const out = `${PRE}_L${L}.jpg`, t = Date.now();
  let st = null;
  for (let attempt = 0; attempt < 4; attempt++) {
   st = await p.evaluate(([a]) => { const g = __g, S = g.S; g.startRun(7, a); S.run = true; S.invul = 999;
    const bn = document.getElementById('banner'); if (bn) { bn.classList.remove('show'); bn.style.visibility = 'hidden'; }
    for (let i = 0; i < 50; i++) { S.invul = 999; g.upd(1 / 60); }
    S.invul = 0; g.upd(1 / 1000); g.render();
    return { over: S.over, s: Math.round(S.s), lvl: S.level + 1, calls: g.info().calls, tris: g.info().tris }; }, [at]);
   if (!st.over) break; at -= 28; console.log('retry', L, 'at', at, 'flush');
  }
  await p.evaluate(() => { for (const id of ['over', 'panel', 'pauseScr', 'start']) { const el = document.getElementById(id); if (el) { el.classList.add('hidden'); el.style.display = 'none'; } } const bn = document.getElementById('banner'); if (bn) bn.style.visibility = 'hidden'; __g.render(); });
  await p.evaluate(() => { for (const id of ['over', 'panel', 'pauseScr', 'start']) { const el = document.getElementById(id); if (el) { el.classList.add('hidden'); el.style.display = 'none'; } } const bn = document.getElementById('banner'); if (bn) bn.style.visibility = 'hidden'; __g.render(); });
  await p.screenshot({ path: out, type: 'jpeg', quality: 95 });
  console.log('shot', out, JSON.stringify(st), 'ms', Date.now() - t, 'flush');
}
await b.close();
se();
