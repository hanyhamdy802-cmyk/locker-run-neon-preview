import { open } from './lib.mjs';
const { b, p } = await open({ w: 600, h: 900 });
try { await p.waitForFunction(() => window.__g, { timeout: 60000 }); } catch (e) { console.log('NOG'); }
const out = await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 12); S.run = true;
  for (let i = 0; i < 20; i++) { S.invul = 999; g.upd(1 / 60); }
  const chunks = g.chunks(); const ch = chunks[1]; const e = ch.ents.find(x => x.type === 'block');
  const rec = []; let prev = null;
  const snap = (tag) => { e.m.updateMatrixWorld(true); const bb = new g.THREE.Box3().setFromObject(e.m); rec.push({ tag, s: Math.round(S.s), rebases: g.rebases(), posY: +e.m.position.y.toFixed(3), baseY: e.baseP ? +e.baseP.y.toFixed(3) : null, grpY: +ch.grp.position.y.toFixed(3), worldMinY: +bb.min.y.toFixed(3) }); };
  snap('t20');
  for (let i = 0; i < 400; i++) { S.invul = 999; g.upd(1 / 60); if (i % 50 === 0) snap('f' + i); }
  return { rec, s: Math.round(S.s), rebases: g.rebases(), alive: !!e.m.parent };
});
console.log(JSON.stringify(out));
await b.close();
