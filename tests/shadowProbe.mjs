import { open } from './lib.mjs';
const { b, p } = await open({ w: 600, h: 900 });
try { await p.waitForFunction(() => window.__g, { timeout: 60000 }); } catch (e) { console.log('NOG'); }
const out = await p.evaluate(() => {
  const g = __g, T = g.THREE, S = g.S; g.startRun(7, 12); S.run = true;
  for (let i = 0; i < 60; i++) { S.invul = 999; g.upd(1 / 60); }
  g.render();
  const chunks = g.chunks(); const rep = [];
  for (const ch of chunks.slice(0, 3)) {
    const kids = ch.grp.children.map(o => ({ t: o.type, mat: o.material ? (o.material.type + '|' + (o.material.transparent ? 'T' : 'O') + '|' + (o.material.color ? o.material.color.getHexString() : '-')) : '-', verts: o.geometry && o.geometry.attributes.position ? o.geometry.attributes.position.count : 0 }));
    const sh = ch.grp.children.filter(o => o.isMesh && o.material && o.material.transparent && o.material.color && o.material.color.getHex() === 0);
    let bb = null; if (sh.length) { const b2 = new T.Box3().setFromObject(sh[0]); bb = { min: [+b2.min.x.toFixed(1), +b2.min.y.toFixed(2), +b2.min.z.toFixed(1)], max: [+b2.max.x.toFixed(1), +b2.max.y.toFixed(2), +b2.max.z.toFixed(1)], visible: sh[0].visible, culled: sh[0].frustumCulled, op: sh[0].material.opacity }; }
    rep.push({ ci: ch.ci, kids: kids.slice(0, 6), nkids: kids.length, shadowCount: sh.length, bb, grpY: +ch.grp.position.y.toFixed(2), roadY: +new T.Box3().setFromObject(ch.grp.children[0]).max.y.toFixed(2) });
  }
  return { rep, calls: g.info().calls };
});
console.log(JSON.stringify(out, null, 1));
await b.close();
