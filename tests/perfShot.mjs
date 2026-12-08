import { open } from './lib.mjs';
const { b, p } = await open({ w: 1080, h: 1920 });
try { await p.waitForFunction(() => window.__avatar, { timeout: 60000 }); } catch (e) { console.log('NOAVATAR'); }
const st = await p.evaluate(() => { const g = __g, S = g.S; g.startRun(7, 12); S.run = true; S.invul = 999;
  const bn = document.getElementById('banner'); if (bn) { bn.classList.remove('show'); bn.style.visibility = 'hidden'; }
  for (let i = 0; i < 60; i++) { S.invul = 999; g.upd(1 / 60); }
  const cruise = { speed: +S.speed.toFixed(2), pushW: S.pushW };
  S.mul = .9; S.speed = 14.4; g.upd(1 / 60); const accel = { speed: +S.speed.toFixed(2), pushW: S.pushW };
  S.invul = 0; g.upd(1 / 1000); g.render();
  return { cruise, accel, calls: g.info().calls, tris: g.info().tris }; });
console.log('state', JSON.stringify(st));
await p.keyboard.press('i');
await new Promise(r => setTimeout(r, 3500));
const hud = await p.evaluate(() => { const e = document.getElementById('perfhud'); return e ? { visible: e.style.display !== 'none', text: e.textContent } : null; });
console.log('hud', JSON.stringify(hud));
await p.screenshot({ path: '/downloads/perf_shot.jpg', type: 'jpeg', quality: 95 });
console.log('shot /downloads/perf_shot.jpg');
await b.close();

