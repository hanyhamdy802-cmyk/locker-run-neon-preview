import puppeteer from 'puppeteer-core';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 200000 });
const pg = await b.newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 40000 });
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel && window.__ents, { timeout: 40000, polling: 200 });
const res = await pg.evaluate(() => {
  const g = window.__g, S = g.S, DT = 1 / 30, END = 13000;
  window.__startLevel(1); S.s = 0; S.paused = false; S.run = true; S.over = false; S.invul = 1; S.lane = 0; S.x = 0; S.hits = 0;
  const seen = new Map(), secs = [0,0,0,0,0,0]; let guard = 0;
  while (S.s < END && guard++ < 60000) {
    S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; }
    g.upd(DT);
    const lv = Math.max(0, Math.min(5, (window.__g.S.level | 0)));
    secs[lv] += DT;
    for (const e of window.__ents()) {
      if (!(e.type === 'block' || e.type === 'mover')) continue;
      if (!seen.has(e)) seen.set(e, { s: e.s, lane: e.lane, lethal: !!e.lethal, pair: e.pair || 0, type: e.type, lv: Math.max(0, Math.min(5, S.level | 0)) });
    }
  }
  const all = [...seen.values()];
  const byLv = [0,1,2,3,4,5].map(L => {
    const lv = all.filter(e => { const d = e.s; let l = 0; const LV = [0, 0, 0, 0, 0, 0]; return true; });
    return null;
  });
  // bucket using the game's own level for the obstacle's s, via a fresh call
  
  const out = [];
  for (let L = 0; L < 6; L++) {
    const set = all.filter(e => e.lv === L && e.s >= 200);
    const pairs = set.filter(e => e.pair === 1);
    let p0 = 0, p1 = 0, p2 = 0, noP = 0;
    for (const p of pairs) {
      let partner = null;
      for (const q of set) { if (q === p) continue; if (q.lane === p.lane) continue; if (q.s < p.s && p.s - q.s <= 120) partner = q; }
      if (!partner) { noP++; continue; }
      const n = (p.lethal ? 1 : 0) + (partner.lethal ? 1 : 0);
      if (n === 0) p0++; else if (n === 1) p1++; else p2++;
    }
    out.push({ L: L + 1, obstacles: set.length, secs: +secs[L].toFixed(1), perSec: +(set.length / Math.max(.001, secs[L])).toFixed(2), pairs: pairs.length, lethal0: p0, lethal1: p1, lethal2: p2, noPartner: noP, lethalPct: +(100 * set.filter(e => e.lethal).length / Math.max(1, set.length)).toFixed(1) });
  }
  const t0 = out.reduce((a, x) => a + x.pairs, 0), t1 = out.reduce((a, x) => a + x.lethal0, 0), t2 = out.reduce((a, x) => a + x.lethal1, 0), t3 = out.reduce((a, x) => a + x.lethal2, 0); return { out, sEnd: Math.round(S.s), total: all.length, pairsAll: t0, l0: t1, l1: t2, l2: t3 };
});
console.log(JSON.stringify(res.out).replace(/\},\{/g, '},\n{'));
console.log('sEnd=' + res.sEnd + ' obstacles=' + res.total + ' pairs=' + res.pairsAll + ' 0lethal=' + res.l0 + ' 1lethal=' + res.l1 + ' 2lethal=' + res.l2 + ' errs=' + JSON.stringify(errs.slice(0, 2)));
await pg.close(); await b.disconnect();
