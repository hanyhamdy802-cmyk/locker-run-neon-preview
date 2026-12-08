import { open } from './lib.mjs';
const { b, p } = await open({ w: 400, h: 800 });
const errs = []; p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 160)); });
const t0 = Date.now();
await p.waitForFunction(() => window.__g, { timeout: 60000 });
const hasAvatar = await p.evaluate(() => !!window.__avatar);
console.log('LOADED in', Date.now() - t0, 'ms avatar', hasAvatar);
console.log('ERRS', JSON.stringify(errs.slice(0, 5)));
await b.close();
