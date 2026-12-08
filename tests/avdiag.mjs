import { open } from './lib.mjs';
const { b, p } = await open({ w: 1080, h: 1920 });
try { await p.waitForFunction(() => window.__avatar, { timeout: 60000 }); } catch (e) {}
const r = await p.evaluate(() => { const g = __g, S = g.S; g.startRun(7, 0); S.run = true; S.invul = 999;
  for (let i = 0; i < 50; i++) { S.invul = 999; g.upd(1 / 60); }
  g.render(); const i1 = g.info(); const on = { calls: i1.calls, tris: i1.tris };
  const hid = []; g.scene.traverse(o => { if (o.isSkinnedMesh) { hid.push(o); o.visible = false; } });
  g.render(); const i2 = g.info(); const off = { calls: i2.calls, tris: i2.tris };
  for (const o of hid) o.visible = true;
  return { on, off, skinned: hid.length };
});
console.log(JSON.stringify(r));
await b.close();
