import { open } from './lib.mjs';
import fs from 'fs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.waitForFunction(() => window.__avatar, { timeout: 120000 });
const out = await p.evaluate(() => {
  const g = __g, S = g.S, T = g.THREE; g.startRun(7, 240); S.run = true;
  for (let i = 0; i < 40; i++) { S.invul = 9999; g.upd(1 / 60); }
  const pv = g.player.position.clone();
  const desc = (o) => { const m = o.material, geo = o.geometry; let size = null;
    if (geo) { if (!geo.boundingBox) geo.computeBoundingBox(); const s = geo.boundingBox.getSize(new T.Vector3()); size = [+s.x.toFixed(2), +s.y.toFixed(2), +s.z.toFixed(2)]; }
    return { name: o.name || '', type: o.type, mat: m ? m.type : null, blend: m ? m.blending : null, transp: m ? !!m.transparent : null, op: m && m.opacity !== undefined ? +m.opacity.toFixed(2) : null, color: m && m.color ? '#' + m.color.getHexString() : null, map: !!(m && m.map), ro: o.renderOrder, vis: o.visible, size, parent: o.parent ? o.parent.type + (o.parent.name ? ':' + o.parent.name : '') : null }; };
  const tree = []; const walk = (o, d) => { if (d > 4) return; tree.push({ d, ...desc(o) }); for (const c of o.children) walk(c, d + 1); }; walk(g.player, 0);
  const objs = []; g.scene.traverse(o => { if (!(o.isMesh || o.isSprite || o.isInstancedMesh || o.isPoints)) return; if (o.visible === false) return; const w = new T.Vector3(); o.getWorldPosition(w); const d = w.distanceTo(pv); if (d > 3.5) return; objs.push(o); });
  const near = objs.map((o, i) => ({ id: i, d: +new T.Vector3().setFromMatrixPosition(o.matrixWorld).distanceTo(pv).toFixed(2), ...desc(o) }));
  const proj = pv.clone().project(g.camera); const sx = (proj.x + 1) / 2 * innerWidth, sy = (1 - proj.y) / 2 * innerHeight;
  /* sample mean luminance of a box under the board, straight off the GL canvas */
  const cv = document.createElement('canvas'); cv.width = 240; cv.height = 240; const cx2 = cv.getContext('2d', { willReadFrequently: true });
  const box = { x: Math.max(0, sx - 120), y: Math.max(0, sy - 40), w: 240, h: 240 };
  const lum = () => { g.render(); cx2.drawImage(g.renderer.domElement, box.x, box.y, box.w, box.h, 0, 0, 240, 240); const d = cx2.getImageData(0, 0, 240, 240).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 4) { s += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; n++; } return +(s / n).toFixed(2); };
  const base = lum(); const res = [];
  for (let i = 0; i < objs.length; i++) { objs[i].visible = false; const v = lum(); objs[i].visible = true; res.push({ id: i, lum: v, delta: +(v - base).toFixed(2) }); }
  g.render();
  return { tree, near, res, base, feet: [Math.round(sx), Math.round(sy)], playerY: +pv.y.toFixed(2) };
});
fs.writeFileSync('/tmp/cf.json', JSON.stringify(out));
console.log('BASE', out.base, 'FEET', out.feet, 'PLAYERY', out.playerY);
console.log('TREE', JSON.stringify(out.tree));
console.log('NEAR', JSON.stringify(out.near));
console.log('DELTA', JSON.stringify(out.res));
await b.close();
