import { open } from './lib.mjs';
import fs from 'fs';
/* One browser launch per profile: a single launch with six profiles timed out on software GL before.
   Usage: node tests/deviceMatrix.mjs            -> all profiles
          node tests/deviceMatrix.mjs 0 1        -> only those indexes
   Writes reports/results/deviceMatrix.json after each profile so a timeout keeps the finished rows. */
const P = [
  { name: 'iPhone SE 2', w: 375, h: 667, dpr: 2, ua: 'iPhone', net: '4g', cpu: 1 },
  { name: 'iPhone 12/13', w: 390, h: 844, dpr: 3, ua: 'iPhone', net: '4g', cpu: 1 },
  { name: 'iPhone 14 Pro Max', w: 430, h: 932, dpr: 3, ua: 'iPhone', net: '4g', cpu: 1 },
  { name: 'Pixel 5', w: 393, h: 851, dpr: 2.75, ua: 'Android', net: '4g', cpu: 1 },
  { name: 'Galaxy S8', w: 360, h: 740, dpr: 3, ua: 'Android', net: '3g', cpu: 1 },
  { name: 'weak phone (3G + 4x CPU)', w: 360, h: 640, dpr: 2, ua: 'Android', net: '3g', cpu: 4 },
  { name: 'iPad (wide viewport)', w: 768, h: 1024, dpr: 2, ua: 'iPad', net: '4g', cpu: 1 },
  { name: 'desktop wide (pillar box)', w: 1440, h: 900, dpr: 1, ua: 'Desktop', net: '4g', cpu: 1 },
];
const pick = process.argv.slice(2).map(Number);
const rows = []; const file = 'reports/results/deviceMatrix.json';
fs.mkdirSync('reports/results', { recursive: true });
const flush = () => { let prev = []; try { prev = JSON.parse(fs.readFileSync(file, 'utf8')).rows || []; } catch (e) { }
  const byI = new Map(prev.map(r => [r.i, r])); for (const r of rows) byI.set(r.i, r);
  fs.writeFileSync(file, JSON.stringify({ rows: [...byI.values()].sort((a, b) => a.i - b.i) }, null, 1)); }; /* merge: one profile per run, so a fresh file must not wipe the rows already measured */
for (let i = 0; i < P.length; i++) {
  if (pick.length && !pick.includes(i)) continue;
  const cfg = P[i]; const errs = []; let row = { i, profile: cfg.name, w: cfg.w, h: cfg.h, dpr: cfg.dpr, net: cfg.net, cpu: cfg.cpu, status: 'not run' };
  let b = null;
  try {
    const t0 = Date.now();
    const o = await open({ w: cfg.w, h: cfg.h, dpr: cfg.dpr, mobile: cfg.ua !== 'Desktop', touch: cfg.ua !== 'Desktop' }); b = o.b; const p = o.p;
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 140)); });
    const cdp = await p.createCDPSession();
    const net = { '4g': { offline: false, latency: 70, downloadThroughput: 4 * 1024 * 1024 / 8, uploadThroughput: 1024 * 1024 / 8 }, '3g': { offline: false, latency: 300, downloadThroughput: 400 * 1024 / 8, uploadThroughput: 400 * 1024 / 8 } }[cfg.net];
    await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', net);
    if (cfg.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cfg.cpu });
    await p.reload({ waitUntil: 'load', timeout: 180000 });
    const tg = Date.now();
    await p.waitForFunction(() => window.__g, { timeout: 180000 });
    const gMs = Date.now() - tg;
    let avatar = false; try { await p.waitForFunction(() => window.__avatar, { timeout: 120000 }); avatar = true; } catch { }
    const info = await p.evaluate(() => { const g = __g, S = g.S; g.startRun(7, 200); S.run = true; for (let i = 0; i < 60; i++) { S.invul = 9999; g.upd(1 / 60); } g.render();
      return { tier: g.profile ? g.profile() : null, calls: g.info().calls, tris: g.info().tris, dpr: g.renderer.getPixelRatio(), w: innerWidth, h: innerHeight, canvasW: g.renderer.domElement.clientWidth, canvasH: g.renderer.domElement.clientHeight }; });
    row = { ...row, ...info, avatar, loadMs: gMs, totalMs: Date.now() - t0, errors: errs.length, status: 'ok' };
    await p.screenshot({ path: `/downloads/dm_${i}.png` });
  } catch (e) { row = { ...row, status: 'FAILED', error: String(e).slice(0, 160), errors: errs.length }; }
  finally { if (b) await b.close().catch(() => { }); }
  rows.push(row); flush(); console.log(JSON.stringify(row));
}
console.log('DONE', rows.length);
ush(); console.log(JSON.stringify(row));
}
console.log('DONE', rows.length);
