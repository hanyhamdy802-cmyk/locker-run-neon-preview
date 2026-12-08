import { open } from './lib.mjs';
const { b, p } = await open({ w: 700, h: 1100 });
try { await p.waitForFunction(() => window.__g, { timeout: 60000 }); } catch (e) { console.log('NOG'); }
const out = await p.evaluate(() => {
  const g = __g, T = g.THREE, S = g.S; g.startRun(7, 12); S.run = true;
  for (let i = 0; i < 80; i++) { S.invul = 999; g.upd(1 / 60); }
  g.render();
  let sh = null; g.scene.traverse(o => { if (o.isMesh && o.material && o.material.map && o.material.color && o.material.color.getHex() === 0 && o.geometry.type === 'PlaneGeometry') sh = o; });
  const boards = []; g.player.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry') { const bb = new T.Box3().setFromObject(o); const sz = bb.getSize(new T.Vector3()); if (sz.z > .6 && sz.z < 1.2 && sz.y < .2) boards.push(sz); } });
  const bw = boards.length ? Math.max(...boards.map(z => z.x)) : null, bl = boards.length ? Math.max(...boards.map(z => z.z)) : null;
  const sb = sh ? new T.Box3().setFromObject(sh).getSize(new T.Vector3()) : null;
  return { shadow: sb ? [+sb.x.toFixed(2), +sb.z.toFixed(2)] : null, op: sh ? sh.material.opacity : null, boardW: bw ? +bw.toFixed(2) : null, boardL: bl ? +bl.toFixed(2) : null, ratioW: sb && bw ? +(sb.x / bw).toFixed(2) : null, ratioL: sb && bl ? +(sb.z / bl).toFixed(2) : null, calls: g.info().calls };
});
console.log(JSON.stringify(out));
await b.close();
