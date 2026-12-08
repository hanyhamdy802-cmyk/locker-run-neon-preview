import puppeteer from 'puppeteer-core';
const W = +process.argv[2] || 360, H = +process.argv[3] || 640;
const b = await puppeteer.launch({ protocolTimeout: 300000, executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
const errs = [], logs = [];
p.on('response', r => { if (r.status() >= 400) logs.push('HTTP ' + r.status() + ' ' + r.url()); });
p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
p.on('console', m => { const t = m.type(); if (t === 'error' || t === 'warning') logs.push(t + ': ' + m.text().slice(0, 300)); });
const t0 = Date.now();
try {
  await p.goto('http://127.0.0.1:8099/?test', { waitUntil: 'load', timeout: 180000 });
  console.log('load ms', Date.now() - t0);
  await p.waitForFunction(() => window.__g, { timeout: 170000 });
  console.log('__g ready ms', Date.now() - t0);
  const ok = await p.evaluate(() => { try { __g.startRun(7, 0); __g.S.run = true; for (let i = 0; i < 60; i++) { __g.S.invul = 999; __g.upd(1 / 60); } __g.render(); return { ok: true, s: Math.round(__g.S.s), ents: __g.entities().length, calls: __g.info().calls, tris: __g.info().tris }; } catch (e) { return { ok: false, err: String(e && e.message || e) }; } });
  console.log('run', JSON.stringify(ok));
  await p.screenshot({ path: process.argv[4] || '/tmp/diag.jpg', type: 'jpeg', quality: 90 });
  console.log('shot ok');
} catch (e) { console.log('FAIL', String(e && e.message || e).slice(0, 400)); }
console.log('errors', errs.length, errs.slice(0, 5).join(' | '));
console.log('console', logs.length, logs.slice(0, 8).join(' | '));
await b.close();
