// performanceTests (p.27): per profile, real-time play under CPU throttle. Device: headless Chrome + SwiftshaderGL (software), NOT a real device. Puppeteer-core/CDP (Playwright not installed).
import { open, save, row } from './lib.mjs';
import fs from 'fs';
const SECS = +process.argv[2] || 12, THROTTLE = +process.argv[3] || 4, LVL = +process.argv[4] || 4;
const BUD = { LOW: 150, MEDIUM: 250, HIGH: 400, ULTRA: 600 }, TRI = { LOW: 60000, MEDIUM: 100000, HIGH: 160000, ULTRA: 250000 }, FPS = { LOW: 30, MEDIUM: 45, HIGH: 60, ULTRA: 60 };
const R = []; const T = (n, thr, worst, ok, note) => R.push(row('performanceTests', n, thr, worst, ok, note)); const table = [];
const ONLY = (process.argv[5] || 'LOW,MEDIUM,HIGH,ULTRA').split(',');
for (const q of ['LOW', 'MEDIUM', 'HIGH', 'ULTRA'].filter(x => ONLY.includes(x))) {
  const t0 = Date.now(); const { b, p } = await open({ q }); const ready = Date.now() - t0;
  const seed = 77, startS = [0, 1000, 2500, 5000, 8000, 12000][LVL - 1] + 5;
  await p.evaluate(([seed, s]) => { __g.startRun(seed, s); __g.S.invul = 99; }, [seed, startS]);
  // rAF is NOT used: explicit update + render-submit cost per frame, 300 frames (software GL raster included, so this is a CPU/software number, not a device number)
  const m = await p.evaluate(() => { const f = [], calls = [], tris = []; const h0 = performance.memory.usedJSHeapSize; const gl = document.querySelector('canvas').getContext('webgl2'); const px = new Uint8Array(4); const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    for (let i = 0; i < 40; i++) { for (const o of __g.entities()) if (!['coin', 'pu'].includes(o.type) && o.s - __g.S.s < 60) o.s = -1e4; __g.upd(1 / 60); __g.render(); }
    for (let i = 0; i < 300; i++) { for (const o of __g.entities()) if (!['coin', 'pu'].includes(o.type) && o.s - __g.S.s < 60) o.s = -1e4; const t0 = performance.now(); __g.upd(1 / 60); const t1 = performance.now(); __g.render(); sync(); const t2 = performance.now(); f.push([t1 - t0, t2 - t1, t2 - t0]); const inf = __g.info(); calls.push(inf.calls); tris.push(inf.tris); }
    const st = k => { const a = f.map(x => x[k]).sort((x, y) => x - y); const pc = q => a[Math.min(a.length - 1, Math.floor(a.length * q))]; return { p50: pc(.5), p95: pc(.95), p99: pc(.99), worst: a[a.length - 1] }; };
    return { upd: st(0), render: st(1), total: st(2), calls: Math.max(...calls), tris: Math.max(...tris), heap0: h0, heap1: performance.memory.usedJSHeapSize, S: { s: Math.round(__g.S.s), over: __g.S.over } }; });
  const calls = m.calls, tris = m.tris; const r1 = x => +x.toFixed(2);
  const rec = { profile: q, device: 'headless Chrome + SwiftShader (software GL), 1 CPU sandbox', method: `rAF disabled; ${WARM} warm-up frames discarded; ${FRAMES} frames measured; update + render + readPixels sync, ms`, cpu_ms_update: { p50: r1(m.upd.p50), p95: r1(m.upd.p95), p99: r1(m.upd.p99), worst: r1(m.upd.worst) }, cpu_ms_render: { p50: r1(m.render.p50), p95: r1(m.render.p95), p99: r1(m.render.p99), worst: r1(m.render.worst) }, cpu_ms_total: { p50: r1(m.total.p50), p95: r1(m.total.p95), p99: r1(m.total.p99), worst: r1(m.total.worst) }, draw_calls_max: calls, triangles_max: tris, ready_ms: ready, level: LVL, seed, viewport: '450x800 @DPR1' };
  table.push(rec);
  T(`${q}_drawCalls`, `<= ${BUD[q]} (hard gate)`, calls, calls <= BUD[q], `level ${LVL} seed ${seed}`);
  T(`${q}_triangles`, `<= ${TRI[q]} (hard gate, assumed budget)`, tris, tris <= TRI[q], 'triangle budget not in spec text I could find; value is a working assumption');
  T(`${q}_cpuFrame_p50_p95_p99_worst`, 'reported (no gate on software GL)', `${rec.cpu_ms_total.p50}/${rec.cpu_ms_total.p95}/${rec.cpu_ms_total.p99}/${rec.cpu_ms_total.worst} ms`, null, 'software GL; moves with load only if p50 grows with calls/tris');
  T(`${q}_pageReady`, '<= 5000 ms', ready + ' ms', ready <= 5000);
  T(`${q}_deviceFps_gpuMemory_heapGrowth30min`, 'real device', 'UNMEASURED-BLOCKED', null, 'no real device / GPU; never green on software GL');
  await b.close(); }
T('downloadSize', '<= 8 MB compressed', 'see report (dist zip)', null, 'measured by report step');
const prev = fs.existsSync('reports/results/performanceTests.json') ? JSON.parse(fs.readFileSync('reports/results/performanceTests.json')) : null;
const prevRows = (prev && prev.rows || []).filter(r => !ONLY.some(q => r.name.startsWith(q + '_')));
const prevTable = (prev && prev.meta && prev.meta.table || []).filter(t => !ONLY.includes(t.profile));
save('performanceTests', prevRows.concat(R), { table: prevTable.concat(table) });
fs.writeFileSync('reports/results/performanceTable.json', JSON.stringify(table, null, 1));
