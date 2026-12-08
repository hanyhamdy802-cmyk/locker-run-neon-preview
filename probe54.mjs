import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
const r = await p.evaluate(() => { const g = __g, T = g.THREE, out = [];
  g.player.traverse(o => { if (o.isMesh) { o.updateWorldMatrix(true, false); const bb = new T.Box3().setFromObject(o); out.push({ n: o.name, vis: o.visible, skinned: !!o.isSkinnedMesh, mat: o.material && (o.material.type + ':' + (o.material.name || '')), size: bb.isEmpty() ? null : [ +(bb.max.x-bb.min.x).toFixed(2), +(bb.max.y-bb.min.y).toFixed(2), +(bb.max.z-bb.min.z).toFixed(2) ], y: bb.isEmpty()? null : +bb.min.y.toFixed(2) }); } });
  const tall = out.filter(o=>o.size && o.size[1] > 0.6); return { avatar: window.__avatar ? {ready: window.__avatar.ready, err: window.__avatar.err ? String(window.__avatar.err).slice(0,200) : null} : null, n: out.length, nSkinned: out.filter(o=>o.skinned).length, tallCount: tall.length, tallSample: tall.slice(0,3) }; });
console.log(JSON.stringify(r, null, 1));
await b.close(); process.exit(0);
