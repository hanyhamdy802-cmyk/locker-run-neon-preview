import { open } from './lib.mjs';
const { b, p } = await open({ w: 390, h: 844, q: 'LOW' });
try { await p.waitForFunction(() => window.__g, { timeout: 90000 }); } catch (e) { console.log('NOG'); }
const cdp = await p.createCDPSession();
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const res = await p.evaluate(() => {
  const g = __g, S = g.S; const gl = g.renderer.getContext();
  g.startRun(7, 12); S.run = true; S.invul = 999;
  for (let i = 0; i < 8; i++) { S.invul = 999; g.upd(1 / 60); g.render(); }
  const t = []; const px = new Uint8Array(4);
  for (let i = 0; i < 12; i++) { const a = performance.now(); S.invul = 999; g.upd(1 / 60); g.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); }
  const s = t.slice().sort((x, y) => x - y); const avg = t.reduce((a, c) => a + c, 0) / t.length;
  return { profile: g.profile(), frames: t.length, avgMs: +avg.toFixed(1), medianMs: +s[Math.floor(t.length / 2)].toFixed(1), worstMs: +s[t.length - 1].toFixed(1), over100: t.filter(x => x > 100).length, calls: g.info().calls, tris: g.info().tris };
});
console.log('LOW_4X', JSON.stringify(res));
await b.close();
