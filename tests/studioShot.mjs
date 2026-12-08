import puppeteer from 'puppeteer-core';
const VS = (process.argv[2] || '1,2,3,4,5').split(',').map(Number);
const b = await puppeteer.launch({ protocolTimeout: 600000, executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: 1200, height: 1500, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('PAGEERR', e.message));
p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 200)); });
for (const v of VS) {
  const t = Date.now();
  await p.goto(`http://127.0.0.1:8098/studio/?v=${v}`, { waitUntil: 'load', timeout: 120000 });
  try { await p.waitForFunction(() => window.__ready, { timeout: 90000 }); } catch (e) { console.log('NOTREADY', v); }
  await new Promise(r => setTimeout(r, 500));
  const info = await p.evaluate(() => window.__studio || null);
  await p.screenshot({ path: `/downloads/rider/v${v}.png`, type: 'png' });
  console.log('shot', v, JSON.stringify(info), 'ms', Date.now() - t);
}
await b.close();
