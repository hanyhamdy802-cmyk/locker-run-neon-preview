import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
p.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 300)));
p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 200)); });
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 60000 }).catch(e => console.log('WAITFAIL', String(e).slice(0, 120)));
const a = await p.evaluate(() => ({ av: window.__avatar, err: window.__avatar && window.__avatar.err, deck: window.__deckWorld }));
console.log('AV', JSON.stringify(a).slice(0, 700));
await b.close(); process.exit(0);
