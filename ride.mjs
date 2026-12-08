import puppeteer from 'puppeteer-core';
const URL = process.argv[2];
const LEVELS = (process.argv[3] || '1').split(',').map(Number);
const METRES = +(process.argv[4] || 1500);
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 600000 });
const pg = await b.newPage();
const errs = []; pg.on('pageerror', e => errs.push(String(e)));
await pg.setCacheEnabled(false);
await pg.goto(URL, { waitUntil: 'load', timeout: 60000 });
const build = await pg.evaluate(() => [...document.scripts].map(s => s.src).filter(s => /main-/.test(s)).join(','));
await pg.waitForFunction(() => window.__g && window.__g.S && window.__startLevel, { timeout: 60000, polling: 300 }).catch(() => {});
await new Promise(r => setTimeout(r, 1200));

const out = await pg.evaluate((LEVELS, METRES) => {
  const T = window.__THREE, g = window.__g, S = g.S, HALF = 5.4, LANE = 2.4;
  const roadMat = window.__dbg.roadMat; roadMat.side = T.DoubleSide;
  const meshes = () => { const m = []; for (const c of g.chunks()) c.grp.traverse(o => { if (o.material === roadMat) m.push(o); }); return m; };
  const cast = (o, d) => { const rc = new T.Raycaster(o, d, 0, 8); const h = rc.intersectObjects(meshes(), false)[0]; return h ? h.point : null; };
  const res = { build: '', levels: [] };
  for (const lv of LEVELS) {
    window.__startLevel(lv);
    S.paused = false; S.run = true; S.over = false; S.hits = 0; S.slide = 0;
    const rows = []; const step = 1 / 30; let nextSample = 0; let laneFlip = 0;
    const s0 = S.s;
    let guard = 0;
    while (S.s - s0 < METRES && guard++ < 60000) {
      S.invul = 1; if (S.over) { S.over = false; S.run = true; S.hits = 0; }
      if (S.s - s0 > laneFlip * 300) { laneFlip++; S.lane = [-1, 0, 1][laneFlip % 3]; S.lt = 0; }
      g.upd(step);
      if (S.s >= nextSample) {
        nextSample = S.s + 8;
        const f = g.sample(S.s);
        const p = f.p.clone().addScaledVector(f.R, S.x).addScaledVector(f.U, S.y);
        const up = f.U.clone(), R = f.R.clone();
        // lateral extent of the DRAWN road, measured in the frame's own R/U at the player's s
        let kmin = null, kmax = null, gaps = [];
        let prev = null;
        for (let k = -8; k <= 8.0001; k += 0.25) {
          const o = f.p.clone().addScaledVector(R, k).addScaledVector(up, 3);
          const hit = cast(o, up.clone().negate());
          if (hit) { if (kmin === null) kmin = k; kmax = k; prev = k; } else if (prev !== null && k - prev < 0.3) { /* small hole */ } else prev = null;
        }
        const fa = g.sample(S.s - 6).F, fb = g.sample(S.s + 6).F;
        const turn = Math.acos(Math.max(-1, Math.min(1, fa.dot(fb)))) * 180 / Math.PI;
        const centre = (kmin !== null && kmax !== null) ? (kmin + kmax) / 2 : null;
        rows.push({ s: +S.s.toFixed(1), lane: S.lane, x: +S.x.toFixed(2), y: +S.y.toFixed(2),
          kmin, kmax, centre: centre === null ? null : +centre.toFixed(2),
          width: (kmin === null ? null : +(kmax - kmin).toFixed(2)),
          off: centre === null ? null : +(S.x - centre).toFixed(2),
          edgeL: kmin === null ? null : +(S.x - kmin).toFixed(2), edgeR: kmax === null ? null : +(kmax - S.x).toFixed(2),
          turn: +turn.toFixed(1), speed: +S.speed.toFixed(1) });
      }
    }
    // worst rows: player nearest an edge, or widest centre offset
    const sorted = rows.slice().sort((a, b) => (Math.min(a.edgeL ?? 99, a.edgeR ?? 99)) - (Math.min(b.edgeL ?? 99, b.edgeR ?? 99)));
    const worstEdge = sorted.slice(0, 6);
    const byCentre = rows.filter(r => r.centre !== null).slice().sort((a, b) => Math.abs(b.centre) - Math.abs(a.centre)).slice(0, 6);
    const widths = rows.map(r => r.width).filter(v => v !== null).sort((a, b) => a - b);
    const turns = rows.map(r => r.turn).sort((a, b) => b - a).slice(0, 3);
    res.levels.push({ level: lv, samples: rows.length, sEnd: +S.s.toFixed(0),
      widthMin: widths[0], widthMax: widths[widths.length - 1],
      turns: turns, worstEdge, byCentre });
  }
  return res;
}, LEVELS, METRES);
console.log(JSON.stringify({ build, errs: errs.slice(0, 3), out }, null, 1));
await pg.close(); await b.disconnect();
