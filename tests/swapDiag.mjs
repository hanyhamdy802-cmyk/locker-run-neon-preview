import { open } from './lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true, notest: true });
await p.waitForFunction(() => window.__g, { timeout: 180000 });
await p.evaluate(() => { const of = window.fetch; window.fetch = (u, o) => (String(u).includes('.glb') ? new Promise(r => setTimeout(() => r(of(u, o)), 10000)) : of(u, o)); });
await p.click('#go');
await p.waitForFunction(() => window.__g.S && window.__g.S.run, { timeout: 180000 });
/* freeze the player so both shots are the same instant of the level */
await p.evaluate(() => { const g = __g; g.S.run = false; g.S.speed = 0; g.render(); });
const measure = () => {
  const g = __g, T = g.THREE;
  const board = []; const rider = []; const all = [];
  g.player.traverse(o => {
    if (!o.isMesh && !o.isSkinnedMesh) return;
    const bb = new T.Box3().setFromObject(o); if (!isFinite(bb.min.y)) return;
    const rec = { name: o.name || o.type, vis: o.visible, layers: o.layers.mask, minY: +bb.min.y.toFixed(3), maxY: +bb.max.y.toFixed(3), x: +((bb.min.x + bb.max.x) / 2).toFixed(3), z: +((bb.min.z + bb.max.z) / 2).toFixed(3) };
    all.push(rec);
    const isBoard = /deck|tape|truck|wheel|tail/i.test(o.name) || (bb.max.y - bb.min.y) < .3;
    (isBoard ? board : rider).push(rec);
  });
  const byY = a => a.slice().sort((x, y) => x.minY - y.minY);
  const rMin = rider.length ? Math.min(...rider.map(r => r.minY)) : null;
  const rMax = rider.length ? Math.max(...rider.map(r => r.maxY)) : null;
  const bTop = board.length ? Math.max(...board.map(r => r.maxY)) : null;
  const proj = v => { const q = v.clone().project(g.camera); return (1 - q.y) / 2 * innerHeight; };
  const pv = new T.Vector3(); g.player.getWorldPosition(pv);
  const top = rMax !== null ? proj(new T.Vector3(pv.x, rMax, pv.z)) : null;
  const bot = rMin !== null ? proj(new T.Vector3(pv.x, rMin, pv.z)) : null;
  return { avatarReady: !!(window.__avatar && window.__avatar.ready), boardTopY: bTop, riderMinY: rMin, riderMaxY: rMax,
    footAboveBoard: (rMin !== null && bTop !== null) ? +(rMin - bTop).toFixed(3) : null,
    riderHeight: (rMax !== null && rMin !== null) ? +(rMax - rMin).toFixed(3) : null,
    screenFrac: (top !== null && bot !== null) ? +((bot - top) / innerHeight).toFixed(3) : null,
    meshes: all.length, riderMeshes: rider.length, sample: byY(rider).slice(0, 3) };
};
const A = await p.evaluate(measure);
await p.screenshot({ path: '/downloads/sd_fallback_full.png' });
try { await p.waitForFunction(() => window.__avatar && window.__avatar.ready, { timeout: 60000 }); } catch { }
await p.evaluate(() => { __g.S.run = false; __g.render(); });
await new Promise(r => setTimeout(r, 800));
const B = await p.evaluate(measure);
await p.screenshot({ path: '/downloads/sd_model_full.png' });
console.log('FALLBACK', JSON.stringify(A));
console.log('MODEL', JSON.stringify(B));
await b.close();
