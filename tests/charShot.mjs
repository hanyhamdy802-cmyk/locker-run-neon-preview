import puppeteer from 'puppeteer-core';
const FILES = (process.argv[2] || 'Worker_Male').split(',');
const b = await puppeteer.launch({ protocolTimeout: 600000, executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: 1200, height: 1500, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('PAGEERR', e.message));
for (const f of FILES) {
  const t = Date.now();
  const [fn, tint] = f.split(':');
  await p.goto(`http://127.0.0.1:8098/studio/char.html?f=${fn}${tint ? '&tint=1' : ''}`, { waitUntil: 'load', timeout: 120000 });
  try { await p.waitForFunction(() => window.__ready, { timeout: 90000 }); } catch (e) { console.log('NOTREADY', f); }
  await new Promise(r => setTimeout(r, 400));
  const info = await p.evaluate(() => ({ s: window.__studio || null, err: window.__err || null }));
  await p.screenshot({ path: `/downloads/rider/${fn}${tint ? '_tint' : ''}.png`, type: 'png' });
  console.log('shot', f, JSON.stringify(info), 'ms', Date.now() - t);
}
await b.close();
