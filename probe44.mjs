import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 900000, args: ['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await p.goto('http://127.0.0.1:8099/preview.html', { waitUntil: 'load' });
await new Promise(r => setTimeout(r, 12000));
await p.screenshot({ path: '/downloads/jacket_REF_preview.png' });
console.log('preview shot ok');
await b.close(); process.exit(0);
