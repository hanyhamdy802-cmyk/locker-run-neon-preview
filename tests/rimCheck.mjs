import { open } from './lib.mjs';
const { b, p } = await open({ w: 400, h: 800 });
const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 120)); });
await p.waitForFunction(() => window.__g && window.__avatar, { timeout: 90000 });
const r = await p.evaluate(() => {
  const g = __g; let rim = 0, mats = 0; const seen = new Set();
  g.player.traverse(o => { if (o.isMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { if (!m || seen.has(m)) continue; seen.add(m); mats++; if (m.userData && m.userData.rim) rim++; } } });
  g.startRun(7, 12); const S = g.S; S.run = true; S.invul = 999; for (let i = 0; i < 10; i++) g.upd(1 / 60); g.render();
  return { materials: mats, withRim: rim, calls: g.info().calls };
});
console.log('RIM', JSON.stringify(r), 'ERRS', JSON.stringify(errs.slice(0, 3)));
await b.close();
