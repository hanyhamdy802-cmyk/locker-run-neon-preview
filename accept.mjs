/* Acceptance check (main 6:28): one command, any built dist.
   node accept.mjs [--page index.html] [--runs 1] [--dist dist]
   Returns: console errors, warnings, HTTP 404s/failed requests, whether a run started. Exit 1 on failure. */
import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const PAGE = arg('page', 'index.html'), RUNS = +(arg('runs', 1)), ROOT = path.resolve(arg('dist', 'dist')), PORT = 4411 + Math.floor(Math.random() * 40);
const M = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.bin': 'application/octet-stream' };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end('not found'); } r.writeHead(200, { 'Content-Type': M[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(PORT);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--window-size=390,844'] });
const pg = await b.newPage(); await pg.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
const errors = [], warnings = [], notFound = [];
pg.on('console', m => { const t = m.type(); if (t === 'error') errors.push(m.text().slice(0, 200)); else if (t === 'warning') warnings.push(m.text().slice(0, 200)); });
pg.on('pageerror', e => errors.push(String(e && e.message || e).slice(0, 200)));
pg.on('requestfailed', r => notFound.push(r.url().replace('http://localhost:' + PORT, '') + ' ' + (r.failure() && r.failure().errorText)));
pg.on('response', r => { if (r.status() >= 400) notFound.push(r.url().replace('http://localhost:' + PORT, '') + ' ' + r.status()); });
const t0 = Date.now();
await pg.goto('http://localhost:' + PORT + '/' + PAGE, { waitUntil: 'load' });
let runStarted = false, detail = '';
try {
  await pg.waitForFunction('window.__g && window.__g.startRun', { timeout: 45000 });
  for (let i = 0; i < RUNS; i++) {
    await pg.evaluate(() => { window.__g.startRun(777 + (window.__runN = (window.__runN || 0)), 80); });
    await pg.waitForFunction('window.__g.S && (window.__g.S.s > 6 || window.__g.S.speed > 1)', { timeout: 30000 });
  }
  runStarted = true;
  detail = await pg.evaluate(() => ({ s: +window.__g.S.s.toFixed(1), speed: +window.__g.S.speed.toFixed(1), fps: window.__g.S && window.__g.S.t ? null : null }));
} catch (e) { detail = 'run did not start: ' + String(e.message).slice(0, 120); }
const out = { page: PAGE, runs: RUNS, ms: Date.now() - t0, errors: errors.length, warnings: warnings.length, notFound: notFound.length, runStarted, detail, sample: { errors: errors.slice(0, 5), warnings: warnings.slice(0, 5), notFound: notFound.slice(0, 5) } };
out.ok = errors.length === 0 && notFound.length === 0 && runStarted;
console.log(JSON.stringify(out, null, 1));
await b.close(); srv.close();
process.exit(out.ok ? 0 : 1);
