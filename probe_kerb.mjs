import puppeteer from 'puppeteer-core';
const URL = 'https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb=' + Date.now();
const LV = +(process.argv[2] || 1);
const TARGETS = (process.argv[3] || '210,250,290,330').split(',').map(Number);
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 280000 });
const pg = await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto(URL, { waitUntil: 'load', timeout: 60000 });
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel && window.__silhouetteMask, { timeout: 60000, polling: 300 }).catch(() => {});
await new Promise(r => setTimeout(r, 1800));
const res = await pg.evaluate((LV, TARGETS) => {
  const g = window.__g, S = g.S, HALF = 5.4;
  const comp = window.__dbg.composer, cam = comp.passes[0].camera;
  const ndc = w => { const v = w.clone().project(cam); return +v.x.toFixed(3); };
  window.__startLevel(LV);
  S.paused = false; S.run = true; S.over = false; S.hits = 0; S.slide = 0; S.invul = 1; S.lane = 0; S.lt = 99; S.x = 0;
  const rows = []; let tick = 0; let i = 0;
  const sorted = TARGETS.slice().sort((a, b) => a - b);
  while (i < sorted.length && tick++ < 6000) {
    S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; }
    g.upd(1 / 30);
    if (S.s >= sorted[i]) {
      const f = g.sample(S.s);
      const p = f.p.clone().addScaledVector(f.R, S.x).addScaledVector(f.U, S.y);
      const ahead = {};
      for (const d of [5, 10, 15, 20, 30]) {
        const fa = g.sample(S.s + d);
        ahead[d] = { centre: ndc(fa.p.clone().addScaledVector(fa.U, .02)), left: ndc(fa.p.clone().addScaledVector(fa.R, -(HALF - .1))), right: ndc(fa.p.clone().addScaledVector(fa.R, (HALF - .1))) };
      }
      const camOff = +((cam.position.clone().sub(f.p)).dot(f.R)).toFixed(2);
      const camBack = +((cam.position.clone().sub(f.p)).dot(f.F)).toFixed(2);
      rows.push({ s: +S.s.toFixed(1), fov: +cam.fov.toFixed(1), player: ndc(p.clone().addScaledVector(f.U, .9)),
        kerbL: ndc(f.p.clone().addScaledVector(f.R, -(HALF - .1))), kerbR: ndc(f.p.clone().addScaledVector(f.R, (HALF - .1))),
        camOff, camBack, ahead });
      i++;
    }
  }
  return { rows, sEnd: +S.s.toFixed(1) };
}, LV, TARGETS);
console.log(JSON.stringify(res, null, 1));
await pg.close(); await b.disconnect();
