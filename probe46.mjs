import { open } from './tests/lib.mjs';
const { b, p } = await open();
const r = await p.evaluate(() => { const g = __g; const out = [];
  g.player.traverse(o => { if (o.isMesh) { const ms = [].concat(o.material); for (const m of ms) out.push({ mesh: o.name || (o.parent && o.parent.name) || '?', mat: m.name || m.type, color: m.color ? m.color.getHexString() : null, emissive: m.emissive ? m.emissive.getHexString() : null, map: !!m.map, rough: m.roughness, metal: m.metalness }); } });
  return out.slice(0, 24); });
console.log(JSON.stringify(r, null, 1));
await b.close(); process.exit(0);
