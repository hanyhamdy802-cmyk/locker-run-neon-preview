import { open } from './lib.mjs';
const { b, p } = await open({ w: 400, h: 800 });
const t0 = Date.now();
await p.waitForFunction(() => window.__g, { timeout: 60000 });
const tg = Date.now() - t0;
try { await p.waitForFunction(() => window.__avatar, { timeout: 60000 }); console.log('avatar ok, __g at', tg, 'ms, avatar at', Date.now() - t0, 'ms'); }
catch { console.log('avatar MISSING, __g at', tg, 'ms'); }
await b.close();
