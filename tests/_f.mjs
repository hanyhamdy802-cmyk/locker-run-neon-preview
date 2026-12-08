import { open } from './lib.mjs';
const { b, p } = await open();
p.on('console', m => console.log('C', m.text().slice(0, 300)));
await Promise.race([p.evaluate(() => { const g = __g; g.startRun(7); g.S.run = true; const R = g.renderer; for (let i = 0; i < 8900; i++) { g.S.invul = 1e9; g.upd(1/60); if (i > 8000 && i % 30 === 0 || i === 60) { const pb = R.info.programs.length, ids = R.info.programs.map(q => q.name + ':' + q.cacheKey.length).join('|'); const t1 = performance.now(); g.render(); const d = performance.now() - t1; console.log('r', i, g.S.s | 0, 'ms', d | 0, 'progs', pb, '->', R.info.programs.length, 'geo', R.info.memory.geometries, 'tex', R.info.memory.textures, 'calls', R.info.render.calls, 'tris', R.info.render.triangles); } } console.log('done'); }), new Promise(r => setTimeout(r, 70000))]);
await b.close();
