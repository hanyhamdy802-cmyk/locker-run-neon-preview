import { open } from './lib.mjs';
import fs from 'fs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
const cdp = await p.createCDPSession();
await cdp.send('Network.enable');
await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
const reqs = new Map(); let total = 0, n = 0;
cdp.on('Network.responseReceived', e => { reqs.set(e.requestId, { url: e.response.url, type: e.type, status: e.response.status, enc: e.response.encodedDataLength || 0, mime: e.response.mimeType }); });
cdp.on('Network.loadingFinished', e => { const r = reqs.get(e.requestId); if (r) { r.bytes = e.encodedDataLength; total += e.encodedDataLength; n++; } });
const t0 = Date.now();
await p.reload({ waitUntil: 'load', timeout: 180000 });
await p.waitForFunction(() => window.__g, { timeout: 180000 });
const tG = Date.now() - t0;
const snapG = { bytes: total, requests: n };
await p.waitForFunction(() => window.__avatar, { timeout: 180000 });
const tA = Date.now() - t0;
const snapA = { bytes: total, requests: n };
/* is the loading screen a real progress bar? */
const ui = await p.evaluate(() => {
  const cands = [...document.querySelectorAll('[id*=load i],[class*=load i],[role=progressbar],[id*=progress],[class*=progress]')];
  return cands.slice(0, 8).map(e => ({ tag: e.tagName, id: e.id, cls: e.className, role: e.getAttribute('role'), w: e.getBoundingClientRect().width, text: (e.textContent || '').trim().slice(0, 40) }));
});
const list = [...reqs.values()].filter(r => r.bytes).sort((a, b2) => b2.bytes - a.bytes);
console.log('LOAD_TO_G', JSON.stringify({ ms: tG, ...snapG }));
console.log('LOAD_TO_AVATAR', JSON.stringify({ ms: tA, ...snapA }));
console.log('TOP5', JSON.stringify(list.slice(0, 5).map(r => ({ url: r.url.replace('http://127.0.0.1:8099', ''), bytes: r.bytes, mime: r.mime, type: r.type }))));
console.log('ALL', JSON.stringify(list.map(r => ({ u: r.url.replace('http://127.0.0.1:8099', ''), b: r.bytes }))));
console.log('UI', JSON.stringify(ui));
await b.close();
