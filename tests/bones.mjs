import { open } from './lib.mjs';
const { b, p } = await open({ w: 400, h: 800 });
await p.waitForFunction(() => window.__avatar, { timeout: 120000 });
const r = await p.evaluate(() => {
  const g = __g; const out = [];
  g.player.traverse(o => { if (o.isBone && /spine|chest|neck|shoulder|hips/i.test(o.name)) { const w = new g.THREE.Vector3(); o.getWorldPosition(w); out.push({ n: o.name, w: [+w.x.toFixed(2), +w.y.toFixed(2), +w.z.toFixed(2)] }); } });
  const av = g.player.children.find(c => c.type === 'Group' && c.children.length);
  return { bones: out, avatarScale: av ? av.scale.x : null };
});
console.log(JSON.stringify(r));
await b.close();
