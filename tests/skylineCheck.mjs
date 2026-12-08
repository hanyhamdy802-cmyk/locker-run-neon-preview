import { open } from './lib.mjs';
const { b, p } = await open({ w: 600, h: 1000 });
const st = await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 12); S.run = true;
  for (let i = 0; i < 90; i++) { S.invul = 999; g.upd(1 / 60); }
  const bn = document.getElementById('banner'); if (bn) { bn.classList.remove('show'); bn.style.visibility = 'hidden'; }
  g.render();
  const sk = g.scene.children.find(o => o.isMesh && o.material && o.material.type === 'MeshBasicMaterial' && o.frustumCulled === false);
  return { found: !!sk, pos: sk ? [+sk.position.x.toFixed(1), +sk.position.y.toFixed(1), +sk.position.z.toFixed(1)] : null, children: g.scene.children.length };
});
console.log(JSON.stringify(st));
await p.screenshot({ path: '/downloads/sky_on.jpg', type: 'jpeg', quality: 90 });
await p.evaluate(() => { const g = __g; const sk = g.scene.children.find(o => o.isMesh && o.material && o.material.type === 'MeshBasicMaterial' && o.frustumCulled === false); if (sk) sk.visible = false; g.render(); });
await p.screenshot({ path: '/downloads/sky_off.jpg', type: 'jpeg', quality: 90 });
console.log('shots on/off');
await b.close();
