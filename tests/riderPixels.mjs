import { open } from './lib.mjs';
import fs from 'fs';
const { b, p } = await open({ w: 390, h: 844, dpr: 1, mobile: true, touch: true, notest: true });
await p.waitForFunction(() => window.__g, { timeout: 180000 });
await p.evaluate(() => { const of = window.fetch; window.fetch = (u, o) => (String(u).includes('.glb') ? new Promise(r => setTimeout(() => r(of(u, o)), 9000)) : of(u, o)); });
await p.click('#go');
await p.waitForFunction(() => window.__g.S && window.__g.S.run, { timeout: 180000 });
await new Promise(r => setTimeout(r, 2500)); /* let the chase camera settle before anything is measured */
const meta = async () => p.evaluate(() => { const g = __g; const d = g.camera.position.distanceTo(g.player.position); return { fov: g.camera.fov, dist: +d.toFixed(3), h: innerHeight, w: innerWidth, dpr: devicePixelRatio, s: Math.round(g.S.s), avatarReady: !!(window.__avatar && window.__avatar.ready) }; });
const shot = async (name, hide) => {
  await p.evaluate(([hide]) => { const g = __g, R = g.rider;
    if (hide === 'rider') { if (R.body.visible) R.body.visible = false; else { const L = R.lean(); if (L) L.visible = false; } }
    if (hide === 'deck') R.deck.forEach(d => d.visible = false);
    g.render(); }, [hide]);
  await p.screenshot({ path: `/downloads/rp_${name}.jpg`, type: 'jpeg', quality: 92 });
  await p.evaluate(([hide]) => { const g = __g, R = g.rider;
    if (hide === 'rider') { R.body.visible = true; const L = R.lean(); if (L) L.visible = true; }
    if (hide === 'deck') R.deck.forEach(d => d.visible = true);
    g.render(); }, [hide]);
};
const A = await meta(); await shot('A_on', 'none'); await shot('A_off', 'rider'); await shot('A_deck', 'deck');
try { await p.waitForFunction(() => window.__avatar && window.__avatar.ready, { timeout: 90000 }); } catch { }
await new Promise(r => setTimeout(r, 2500));
const B = await meta(); console.log('META_B', JSON.stringify(B));
await shot('B_on', 'none'); await shot('B_off', 'rider'); await shot('B_deck', 'deck');
console.log('META_A', JSON.stringify(A));
console.log('META_B', JSON.stringify(B));
await b.close();
