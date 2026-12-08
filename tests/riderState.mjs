import { open } from './lib.mjs';
const BLOCK = process.argv[2] === 'block';
const { b, p } = await open({ w: 390, h: 844, dpr: 1, mobile: true, touch: true, notest: true });
const cdp = await p.createCDPSession(); await cdp.send('Network.enable');
if (BLOCK) await cdp.send('Network.setBlockedURLs', { urls: ['*.glb'] });
await p.waitForFunction(() => window.__g, { timeout: 180000 });
await p.click('#go');
await p.waitForFunction(() => window.__g.S && window.__g.S.run, { timeout: 180000 });
await p.waitForFunction(() => { const g = __g; return g.camera.position.distanceTo(g.player.position) > 7.5; }, { timeout: 60000 });
await p.evaluate(() => { const b2 = document.getElementById('pbtn'); if (b2) b2.click(); }); /* freeze the scene */
await new Promise(r => setTimeout(r, 400));
const r = await p.evaluate(() => {
  const g = __g, R = g.rider, T = g.THREE;
  const visBox = root => { const box = new T.Box3(); let any = false;
    root.traverse(o => { if (!(o.isMesh || o.isSkinnedMesh)) return; let vis = o.visible, q = o; while (q) { if (!q.visible) vis = false; q = q.parent; } if (!vis) return;
      const bb = new T.Box3().setFromObject(o); if (!isFinite(bb.min.y)) return; box.union(bb); any = true; });
    return any ? box : null; };
  const deck = visBox({ traverse: cb => R.deck.forEach(cb) });
  const body = R.body.visible ? visBox(R.body) : null;
  const lean = R.lean(); const model = lean ? visBox(lean) : null;
  const who = body ? 'fallback' : (model ? 'model' : 'none');
  const bx = body || model;
  const cam = g.camera; const H = innerHeight;
  const rowOf = y => { const q = new T.Vector3(g.player.position.x, y, g.player.position.z).project(cam); return (1 - q.y) / 2 * H; };
  return { which: who, avatarReady: !!(window.__avatar && window.__avatar.ready), deckTopY: deck ? +deck.max.y.toFixed(3) : null,
    riderMinY: bx ? +bx.min.y.toFixed(3) : null, riderMaxY: bx ? +bx.max.y.toFixed(3) : null,
    height_m: bx ? +(bx.max.y - bx.min.y).toFixed(3) : null,
    footAboveDeck_m: (bx && deck) ? +(bx.min.y - deck.max.y).toFixed(3) : null,
    zCentre: bx ? +((bx.min.z + bx.max.z) / 2).toFixed(3) : null, deckZ: deck ? +((deck.min.z + deck.max.z) / 2).toFixed(3) : null,
    screenFrac: bx ? +((rowOf(bx.min.y) - rowOf(bx.max.y)) / H).toFixed(3) : null,
    playerY: +g.player.position.y.toFixed(3), dist: +g.camera.position.distanceTo(g.player.position).toFixed(2) };
});
console.log('STATE', JSON.stringify(r));
await p.screenshot({ path: `/downloads/rs_${BLOCK ? 'fallback' : 'model'}.jpg`, type: 'jpeg', quality: 92 });
await b.close();
