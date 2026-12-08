import puppeteer from 'puppeteer-core';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 200000 });
const pg = await b.newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 40000 });
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel && window.__ents, { timeout: 40000, polling: 200 });
const res = await pg.evaluate(() => {
  const g = window.__g, S = g.S, DT = 1 / 30;
  window.__pairLog = [];
  window.__startLevel(1); S.s = 0; S.paused = false; S.run = true; S.over = false; S.invul = 1; S.lane = 0; S.x = 0; S.hits = 0;
  let guard = 0; while (S.s < 13000 && guard++ < 90000) { S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; } g.upd(DT); }
  const log = window.__pairLog;
  let ok = 0, bad = 0; const bads = [];
  for (const r of log) { if (r.got === r.want && r.want === !r.first) ok++; else { bad++; if (bads.length < 5) bads.push(r); } }
  const firstTrue = log.filter(r => r.first).length; return { sEnd: Math.round(S.s), pairs: log.length, consistent: ok, inconsistent: bad, firstRed: firstTrue, secondRed: log.length - firstTrue, bads, sample: log.slice(0, 4) };
});
console.log(JSON.stringify(res));
console.log('errs=' + JSON.stringify(errs.slice(0, 2)));
await pg.close(); await b.disconnect();
