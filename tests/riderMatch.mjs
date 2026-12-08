import { open } from './lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true, notest: true });
await p.waitForFunction(() => window.__g, { timeout: 180000 });
await p.evaluate(() => { const of = window.fetch; window.fetch = (u, o) => (String(u).includes('.glb') ? new Promise(r => setTimeout(() => r(of(u, o)), 12000)) : of(u, o)); });
await p.click('#go');
await p.waitForFunction(() => window.__g.S && window.__g.S.run, { timeout: 180000 });
const probe = () => {
  const g = __g, T = g.THREE, R = g.rider;
  const visBox = root => { const box = new T.Box3(); let any = false;
    root.traverse(o => { if (!(o.isMesh || o.isSkinnedMesh)) return; let vis = o.visible, q = o; while (q) { if (!q.visible) vis = false; q = q.parent; } if (!vis) return;
      const bb = new T.Box3().setFromObject(o); if (!isFinite(bb.min.y)) return; box.union(bb); any = true; });
    return any ? box : null; };
  const deckBox = visBox(R.deck[0] ? { traverse: cb => R.deck.forEach(cb) } : R.avatar);
  const bodyBox = R.body.visible ? visBox(R.body) : null;
  const lean = R.lean(); const modelBox = lean ? visBox(lean) : null;
  const cam = g.camera; const proj = y => { const q = new T.Vector3(g.player.position.x, y, g.player.position.z).project(cam); return (1 - q.y) / 2 * innerHeight; };
  const pack = bx => bx ? { minY: +bx.min.y.toFixed(3), maxY: +bx.max.y.toFixed(3), h: +(bx.max.y - bx.min.y).toFixed(3), frac: +((proj(bx.min.y) - proj(bx.max.y)) / innerHeight).toFixed(3) } : null;
  return { avatarReady: !!(window.__avatar && window.__avatar.ready), deck: pack(deckBox), fallback: pack(bodyBox), model: pack(modelBox),
    footAboveDeck: (bodyBox || modelBox) && deckBox ? +(((bodyBox || modelBox).min.y) - deckBox.max.y).toFixed(3) : null };
};
const A = await p.evaluate(probe); await p.screenshot({ path: '/downloads/rm_fallback.png' });
try { await p.waitForFunction(() => window.__avatar && window.__avatar.ready, { timeout: 60000 }); } catch { }
await new Promise(r => setTimeout(r, 900));
const B = await p.evaluate(probe); await p.screenshot({ path: '/downloads/rm_model.png' });
console.log('A', JSON.stringify(A));
console.log('B', JSON.stringify(B));
await b.close();
