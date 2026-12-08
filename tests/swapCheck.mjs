import { open } from './lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true, notest: true });
await p.waitForFunction(() => window.__g, { timeout: 180000 });
/* hold the model request for 8 s so the fallback rider is on screen long enough to shoot */
await p.evaluate(() => { const of = window.fetch; window.fetch = (u, o) => (String(u).includes('.glb') ? new Promise(r => setTimeout(() => r(of(u, o)), 8000)) : of(u, o)); });
await p.click('#go');
await p.waitForFunction(() => window.__g.S && window.__g.S.run, { timeout: 180000 });
await p.waitForTimeout ? await p.waitForTimeout(400) : await new Promise(r => setTimeout(r, 400));
const before = await p.evaluate(() => { const g = __g; const body = g.player.children.find(o => o.type === 'Group' && o.visible); return { avatarReady: !!(window.__avatar && window.__avatar.ready), fallbackVisible: !!body, playerPos: g.player.position.toArray().map(v => +v.toFixed(2)) }; });
await p.screenshot({ path: '/downloads/sw_fallback.png' });
try { await p.waitForFunction(() => window.__avatar && window.__avatar.ready, { timeout: 60000 }); } catch { }
await new Promise(r => setTimeout(r, 600));
const after = await p.evaluate(() => { const g = __g; const vis = g.player.children.filter(o => o.type === 'Group' && o.visible).length; const bar = document.getElementById('bootPct'); return { avatarReady: !!(window.__avatar && window.__avatar.ready), visibleGroups: vis, barText: bar ? bar.textContent : null, playerPos: g.player.position.toArray().map(v => +v.toFixed(2)) }; });
await p.screenshot({ path: '/downloads/sw_model.png' });
console.log('BEFORE', JSON.stringify(before));
console.log('AFTER', JSON.stringify(after));
await b.close();
