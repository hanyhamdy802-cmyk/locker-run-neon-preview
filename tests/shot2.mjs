// shot2: stills at 1080x1920 with the shield bubble suppressed. args: PREFIX LEVEL SEEK1,SEEK2,...
import { open } from './lib.mjs';
const PRE = process.argv[2] || '/downloads/S', L = +process.argv[3] || 1, SEEKS = (process.argv[4] || '0').split(',').map(Number);
const LV = [0, 1000, 2500, 5000, 8000, 12000];
const { b, p } = await open({ w: 1080, h: 1920 });
console.log('open done flush');
for (const sk of SEEKS) {
  const at = LV[L - 1] + (L > 1 ? 5 : 0) + sk, out = `${PRE}_${sk}.jpg`, t = Date.now();
  const st = await p.evaluate(([a]) => { const g = __g, S = g.S; g.startRun(7, a); S.run = true; S.invul = 999;
    const bn = document.getElementById('banner'); if (bn) { bn.classList.remove('show'); bn.style.visibility = 'hidden'; }
    for (let i = 0; i < 50; i++) { S.invul = 999; g.upd(1 / 60); }
    S.invul = 0; g.upd(1 / 1000); g.render();
    return { s: Math.round(S.s), calls: g.info().calls, tris: g.info().tris, shield: S.pu.shield > 0 }; }, [at]);
  await p.screenshot({ path: out, type: 'jpeg', quality: 95 });
  console.log('shot', out, JSON.stringify(st), 'ms', Date.now() - t, 'flush');
}
await b.close();
