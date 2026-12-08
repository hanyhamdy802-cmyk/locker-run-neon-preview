import { open } from './lib.mjs';
import fs from 'fs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.waitForFunction(() => window.__avatar, { timeout: 120000 });
const info = await p.evaluate(() => {
  const g = __g, S = g.S, T = g.THREE; g.startRun(7, 240); S.run = true;
  for (let i = 0; i < 40; i++) { S.invul = 9999; g.upd(1 / 60); }
  const pv = g.player.position.clone();
  const desc = (o) => { const m = o.material, geo = o.geometry; let size = null;
    if (geo) { if (!geo.boundingBox) geo.computeBoundingBox(); const s = geo.boundingBox.getSize(new T.Vector3()); size = [+s.x.toFixed(2), +s.y.toFixed(2), +s.z.toFixed(2)]; }
    return { name: o.name || '', type: o.type, mat: m ? m.type : null, blend: m ? m.blending : null, transp: m ? !!m.transparent : null, op: m && m.opacity !== undefined ? +m.opacity.toFixed(2) : null, color: m && m.color ? '#' + m.color.getHexString() : null, map: !!(m && m.map), ro: o.renderOrder, vis: o.visible, size }; };
  /* 1) the rider subtree */
  const tree = []; const walk = (o, d) => { if (d > 4) return; tree.push({ d, ...desc(o) }); for (const c of o.children) walk(c, d + 1); };
  walk(g.player, 0);
  /* 2) everything else in the scene whose world position sits within 3 m of the player */
  const near = []; g.scene.traverse(o => { if (!o.isMesh && !o.isPoints && !o.isSprite && !o.isInstancedMesh) return;
    if (o.parent && (o.parent === g.player || o === g.player)) return; if (o.visible === false) return;
    const w = new T.Vector3(); o.getWorldPosition(w); const d = w.distanceTo(pv); if (d > 3.5) return;
    near.push({ id: near.length, d: +d.toFixed(2), ...desc(o), parent: o.parent ? o.parent.type + (o.parent.name ? ':' + o.parent.name : '') : null }); });
  const proj = pv.clone().project(g.camera); const sx = (proj.x + 1) / 2 * innerWidth, sy = (1 - proj.y) / 2 * innerHeight;
  window.__cands = near.map(n => { const found = []; g.scene.traverse(o => { if (o.isMesh && o.uuid === n.uuid) found.push(o); }); return n; });
  window.__nearObjs = []; g.scene.traverse(o => { if ((o.isMesh || o.isSprite || o.isInstancedMesh) && o.visible !== false) { const w = new T.Vector3(); o.getWorldPosition(w); if (w.distanceTo(pv) <= 3.5) window.__nearObjs.push(o); } });
  g.render();
  return { tree, near, sx: Math.round(sx), sy: Math.round(sy), playerY: +pv.y.toFixed(2) };
});
console.log('PLAYER', JSON.stringify(info.tree));
console.log('NEAR', JSON.stringify(info.near));
console.log('FEET', info.sx, info.sy, info.playerY);
const clip = { x: Math.max(0, info.sx - 140), y: Math.max(0, info.sy - 90), width: 280, height: 260 };
await p.screenshot({ path: '/downloads/cf/base.png', clip });
for (let i = 0; i < info.near.length; i++) {
  const ok = await p.evaluate(([i]) => { const o = window.__nearObjs[i]; if (!o) return false; o.visible = false; __g.render(); return true; }, [i]);
  if (!ok) continue;
  await p.screenshot({ path: `/downloads/cf/hide_${i}.png`, clip });
  await p.evaluate(([i]) => { const o = window.__nearObjs[i]; if (o) o.visible = true; __g.render(); }, [i]);
}
await p.screenshot({ path: '/downloads/cf/full.png' });
await b.close();
