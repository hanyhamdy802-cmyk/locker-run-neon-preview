import { open } from './lib.mjs';
const PRE = process.argv[2] || '/downloads/AV', L = +process.argv[3] || 1, SEEKS = (process.argv[4] || '0').split(',').map(Number);
const LV = [0, 1000, 2500, 5000, 8000, 12000];
const { b, p } = await open({ w: 1080, h: 1920 });
try { await p.waitForFunction(() => window.__avatar, { timeout: 60000 }); } catch (e) { console.log('NOAVATAR'); }
console.log('avatar', JSON.stringify(await p.evaluate(() => window.__avatar || null)));
for (const sk of SEEKS) {
  const at = LV[L - 1] + (L > 1 ? 5 : 0) + sk, out = `${PRE}_${sk}.jpg`;
  const st = await p.evaluate(([a]) => { const g = __g, S = g.S; g.startRun(7, a); S.run = true; S.invul = 999;
    const bn = document.getElementById('banner'); if (bn) { bn.classList.remove('show'); bn.style.visibility = 'hidden'; }
    for (let i = 0; i < 50; i++) { S.invul = 999; g.upd(1 / 60); }
    S.invul = 0; g.upd(1 / 1000); g.render();
    return { s: Math.round(S.s), calls: g.info().calls, tris: g.info().tris }; }, [at]);
  await p.screenshot({ path: out, type: 'jpeg', quality: 95 });
  console.log('shot', out, JSON.stringify(st));
}
await b.close();
