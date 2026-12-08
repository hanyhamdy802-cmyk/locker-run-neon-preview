import puppeteer from 'puppeteer-core';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 200000 });
const pg = await b.newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 40000 });
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel && window.__ents, { timeout: 40000, polling: 200 });
const res = await pg.evaluate(() => {
  const g = window.__g, S = g.S, out = [];
  const DT = 1 / 30;
  for (let L = 1; L <= 6; L++) {
    window.__startLevel(L);
    S.s = 0; S.paused = false; S.run = true; S.over = false; S.invul = 1; S.lane = 0; S.x = 0; S.hits = 0;
    g.advance(180); let t = 0; while (t++ < 200 && S.s < 200) { S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; } g.upd(DT); }
    const seen = new Map(); let secs = 0, guard = 0, sMin = 1e9, sMax = 0;
    while (S.s < 2300 && guard++ < 40000) {
      S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; }
      g.upd(DT); secs += DT; if (S.s < sMin) sMin = S.s; if (S.s > sMax) sMax = S.s;
      for (const e of window.__ents()) {
        if (!(e.type === 'block' || e.type === 'mover')) continue;
        if (e.s < 200 || e.s > 2300) continue;
        if (!seen.has(e)) seen.set(e, { s: e.s, lane: e.lane, lethal: !!e.lethal, pair: e.pair || 0, type: e.type });
      }
    }
    const all = [...seen.values()].sort((a, b) => a.s - b.s);
    const pairs = all.filter(e => e.pair === 1);
    let p0 = 0, p1 = 0, p2 = 0, noP = 0;
    for (const p of pairs) {
      let partner = null;
      for (const q of all) { if (q === p) continue; if (q.s < p.s && p.s - q.s <= 120) partner = q; }
      if (!partner) { noP++; continue; }
      const n = (p.lethal ? 1 : 0) + (partner.lethal ? 1 : 0);
      if (n === 0) p0++; else if (n === 1) p1++; else p2++;
    }
    out.push({ L, obstacles: all.length, secs: +secs.toFixed(1), perSec: +(all.length / secs).toFixed(2), pairs: pairs.length, lethal0: p0, lethal1: p1, lethal2: p2, noPartner: noP, lethalSharePct: +(100 * all.filter(e => e.lethal).length / Math.max(1, all.length)).toFixed(1), sEnd: Math.round(S.s), sRange: Math.round(sMax - sMin) });
  }
  return out;
});
console.log(JSON.stringify(res).replace(/\},\{/g, '},\n{'));
console.log('errs=' + JSON.stringify(errs.slice(0, 3)));
await pg.close(); await b.disconnect();
