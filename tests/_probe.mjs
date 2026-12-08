import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ protocolTimeout: 900000, executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: 450, height: 800 });
p.on('pageerror', e => console.log('ERR', e.message, '\n', (e.stack || '').split('\n').slice(0, 6).join('\n')));
p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)); });
await p.goto('http://127.0.0.1:8099/', { waitUntil: 'load' });
await new Promise(r => setTimeout(r, 2500));
console.log('g?', await p.evaluate(() => !!window.__g), await p.evaluate(() => window.__g ? JSON.stringify(window.__g.perf()) : 'none'));
await b.close();
