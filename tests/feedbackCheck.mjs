import { open } from './lib.mjs';
const { b, p } = await open({ w: 1080, h: 1920 });
try { await p.waitForFunction(() => window.__g, { timeout: 90000 }); } catch (e) { console.log('NOG'); }
const out = await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 12); S.run = true; S.invul = 999;
  for (let i = 0; i < 40; i++) { S.invul = 999; g.upd(1 / 60); }
  // jump then land, and see the particle system and the shake fire
  const before = { shake: S.shake };
  g.act.jump(); let maxShake = 0, landed = false, fxVisible = false;
  for (let i = 0; i < 120; i++) { S.invul = 999; g.upd(1 / 60); maxShake = Math.max(maxShake, S.shake); }
  let fxMeshes = 0; g.scene.traverse(o => { if (o.isInstancedMesh && o.count === 96) fxMeshes++; });
  return { jumpShakeMax: +maxShake.toFixed(3), fxMeshes, calls: g.info().calls, tier: g.profile(), frameMs: S.frameMs || null, fps: S.fps || null };
});
console.log('FEEDBACK', JSON.stringify(out));
await p.screenshot({ path: '/downloads/shot_feedback.jpg', type: 'jpeg', quality: 95 });
console.log('shot ok');
await b.close();
