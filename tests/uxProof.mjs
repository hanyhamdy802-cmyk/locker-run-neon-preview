// UX proof shots for the new load path: the menu at first paint (module still evaluating), and the spinner
// right after tapping PLAY. 1080x1920, real (non-test) path, no banner.
import puppeteer from 'puppeteer-core';
import fs from 'fs';
fs.mkdirSync('/downloads/shots', { recursive: true });
const b = await puppeteer.launch({ protocolTimeout: 900000, executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
const t0 = Date.now();
await p.goto('http://127.0.0.1:8099/', { waitUntil: 'domcontentloaded' });
const dcl = Date.now() - t0;
const early = await p.evaluate(() => ({ g: !!window.__g, startVisible: !document.getElementById('start').classList.contains('hidden'), bootHidden: document.getElementById('boot').classList.contains('hidden') }));
await p.screenshot({ path: '/downloads/shots/UX_menu_at_first_paint_1080x1920.png' });
const menuShotAt = Date.now() - t0;
await p.waitForFunction(() => !!window.__g, { timeout: 60000 });
const exposedAt = await p.evaluate(() => +(window.__g.perf().t0 + window.__g.perf().exposed).toFixed(0));
await p.evaluate(() => document.getElementById('go').click());
const clickedAt = Date.now() - t0;
const spin0 = await p.evaluate(() => ({ bootVisible: !document.getElementById('boot').classList.contains('hidden') }));
await p.screenshot({ path: '/downloads/shots/UX_boot_spinner_1080x1920.png' });
const spinShotAt = Date.now() - t0;
const spin1 = await p.evaluate(() => ({ bootVisible: !document.getElementById('boot').classList.contains('hidden') }));
await p.waitForFunction(() => { const m = __g.perf(); return m.playable !== undefined && m.firstRender !== undefined; }, { timeout: 90000, polling: 30 });
const perf = await p.evaluate(() => __g.perf());
const paints = await p.evaluate(() => performance.getEntriesByType('paint').map(e => ({ n: e.name, t: +e.startTime.toFixed(0) })));
console.log(JSON.stringify({ domContentLoadedMs: dcl, menuShotAt, early, exposedAt, clickedAt, spin0, spinShotAt, spin1,
  bootSpinnerVisibleMs: +(perf.playable - perf.bootStart).toFixed(0), perf, paints }, null, 1));
await b.close();
