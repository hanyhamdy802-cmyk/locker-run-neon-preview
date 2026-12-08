import { open } from './lib.mjs';
const { b, p } = await open({ w: 1080, h: 1920 });
await p.waitForFunction(() => window.__g, { timeout: 90000 });
await p.waitForFunction(() => window.__avatar, { timeout: 120000 }); /* the rider is the thing being measured: on a cold LOW load __g lands before the model */
const ALL = [['L1_day', 200], ['L3_tunnel', 2700], ['L5_spiral', 8200], ['L6_ultimate', 12200]]; const pick = process.argv.slice(2); const LV = pick.length ? ALL.filter(x => pick.includes(x[0])) : ALL;
const res = [];
for (const [name, at] of LV) {
  const r = await p.evaluate(([at]) => {
    const g = __g, S = g.S, T = g.THREE, gl = g.renderer.getContext();
    g.startRun(7, at); S.run = true; S.invul = 0;
    for (const o of g.entities()) if (!['coin', 'pu'].includes(o.type)) o.s = -1e4;
    for (let i = 0; i < 24; i++) { S.invul = 0; g.upd(1 / 60); }
    g.render(); g.tuneRim(); g.render();
    const pr = g.player.getWorldPosition(new T.Vector3()); const v = pr.clone().project(g.camera);
    const cx = Math.round((v.x + 1) / 2 * gl.drawingBufferWidth), cy = Math.round((1 - v.y) / 2 * gl.drawingBufferHeight);
    const W = 220, H = 320; const x0 = Math.max(0, cx - W / 2), y0 = Math.max(0, cy - H / 2);
    const read = () => { const a = new Uint8Array(W * H * 4); gl.readPixels(x0, y0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
    const on = read(); const sum = a => { let t = 0; for (let i = 0; i < a.length; i += 4) t += a[i] + a[i + 1] + a[i + 2]; return t; }; const onSum = sum(on);
    g.player.children.forEach(c => { if (c.type === 'Group') c.visible = false; }); g.render();
    const off = read(); const offSum = sum(off);
    g.player.children.forEach(c => { if (c.type === 'Group') c.visible = true; }); g.render();
    const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    const L = (a, i) => 0.2126 * lin(a[i]) + 0.7152 * lin(a[i + 1]) + 0.0722 * lin(a[i + 2]);
    const ratios = [];
    for (let i = 0; i < on.length; i += 4) {
      const d = Math.abs(on[i] - off[i]) + Math.abs(on[i + 1] - off[i + 1]) + Math.abs(on[i + 2] - off[i + 2]);
      if (d < 18) continue;                                  // not the rider: road behind is identical
      const a = L(on, i), b2 = L(off, i); const hi = Math.max(a, b2), lo = Math.min(a, b2);
      ratios.push((hi + 0.05) / (lo + 0.05));
    }
    ratios.sort((x, y) => x - y);
    const med = ratios.length ? ratios[ratios.length >> 1] : 0;
    const pass = ratios.filter(x => x >= 3).length;
    return { onSum, offSum, bw: gl.drawingBufferWidth, bh: gl.drawingBufferHeight, level: S.level + 1, s: Math.round(S.s), samples: ratios.length, median: +med.toFixed(2), pctOver3: ratios.length ? Math.round(pass / ratios.length * 100) : 0, min: ratios.length ? +ratios[0].toFixed(2) : 0 };
  }, [at]);
  res.push({ name, ...r });
}
console.log('CONTRAST', JSON.stringify(res));
await b.close();
