import puppeteer from 'puppeteer-core';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 200000 });
const pg = await b.newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 40000 });
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel && window.__ents, { timeout: 40000, polling: 200 });
const res = await pg.evaluate(() => {
  const g = window.__g, out = [];
  for (let L = 1; L <= 6; L++) {
    window.__startLevel(L);
    const seen = new Map();
    let time = 0, prev = 60;
    for (let s = 75; s <= 2400; s += 15) {
      g.advance(s);
      const v = g.speedAt((prev + s) / 2); time += (s - prev) / v; prev = s;
      for (const e of window.__ents()) {
        if (!(e.type === 'block' || e.type === 'mover')) continue;
        if (e.s < 200 || e.s > 2300) continue;
        seen.set(e.type + '|' + e.lane + '|' + Math.round(e.s) + '|' + (e.pair || 0), { s: e.s, lane: e.lane, lethal: !!e.lethal, pair: e.pair || 0, type: e.type });
      }
    }
    const all = [...seen.values()].sort((a, b) => a.s - b.s);
    const pairs = all.filter(e => e.pair === 1);
    let p0 = 0, p1 = 0, p2 = 0, noPartner = 0;
    for (const p of pairs) {
      let partner = null;
      for (const q of all) { if (q === p) continue; if (q.s < p.s && p.s - q.s <= 120) partner = q; }
      if (!partner) { noPartner++; continue; }
      const n = (p.lethal ? 1 : 0) + (partner.lethal ? 1 : 0);
      if (n === 0) p0++; else if (n === 1) p1++; else p2++;
    }
    out.push({ L, obstacles: all.length, seconds: +time.toFixed(1), perSec: +(all.length / time).toFixed(2), pairs: pairs.length, lethal0: p0, lethal1: p1, lethal2: p2, noPartner, lethalShare: +(100 * all.filter(e => e.lethal).length / all.length).toFixed(1) });
  }
  return out;
});
console.log(JSON.stringify(res, null, 0).replace(/\},\{/g, '},\n{'));
console.log('errs=' + JSON.stringify(errs.slice(0, 3)));
await pg.close(); await b.disconnect();
