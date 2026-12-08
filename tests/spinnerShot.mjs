import { open } from './lib.mjs';
const { b, p } = await open({ w: 1080, h: 1920, notest: true });
await p.evaluate(() => { document.getElementById('boot').classList.remove('hidden'); document.getElementById('bootTxt').textContent = 'جارٍ التحميل…'; });
await new Promise(r => setTimeout(r, 300));
await p.screenshot({ path: '/downloads/shots/UX_boot_spinner_1080x1920.png' });
console.log('shot ok');
await b.close();
