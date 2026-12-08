// Startup breakdown on the real (non-test) load path: page load, then a PLAY tap, then the first playable frame.
// All numbers are software-GL headless Chrome (SwiftShader) in this sandbox, not a real device.
import { open } from './lib.mjs';
const { b, p } = await open({ notest: true });
const pre = await p.evaluate(() => {
  const nav = performance.getEntriesByType('navigation')[0] || {};
  const res = performance.getEntriesByType('resource').filter(r => /\.js$/.test(r.name));
  const perf = __g.perf(); const t0 = perf.t0;
  const at = k => perf[k] === undefined ? null : +(t0 + perf[k]).toFixed(1);
  return { nav: { responseEnd: +nav.responseEnd?.toFixed(1), domContentLoaded: +nav.domContentLoadedEventEnd?.toFixed(1) },
    scripts: res.map(r => ({ name: r.name.split('/').pop(), start: +r.startTime.toFixed(1), dur: +r.duration.toFixed(1), size: r.transferSize })),
    t0: +t0.toFixed(1), marks: Object.fromEntries(Object.entries(perf).filter(([k]) => k !== 't0').map(([k, v]) => [k, at(k)])),
    menuVisible: !document.getElementById('start').classList.contains('hidden'), bootHidden: document.getElementById('boot').classList.contains('hidden') };
});
// tap PLAY and wait for the first playable frame
const t0 = Date.now();
await p.click('#go');
await p.waitForFunction(() => { const m = __g.perf(); return m.playable !== undefined && m.firstRender !== undefined; }, { timeout: 120000, polling: 50 });
const post = await p.evaluate(() => { const perf = __g.perf(); const t0 = perf.t0; const at = k => perf[k] === undefined ? null : +(t0 + perf[k]).toFixed(1);
  return { marks: Object.fromEntries(Object.entries(perf).filter(([k]) => k !== 't0').map(([k, v]) => [k, at(k)])), bootHidden: document.getElementById('boot').classList.contains('hidden'), running: __g.S.run,
    programs: __g.renderer.info.programs.length, calls: __g.renderer.info.render.calls, tris: __g.renderer.info.render.triangles }; });
const m = post.marks, pm = pre.marks;
const seg = (a, b2) => (m[a] != null && m[b2] != null) ? +(m[b2] - m[a]).toFixed(1) : null;
console.log(JSON.stringify({
  beforePlay: { htmlToModuleStart: pre.t0, threeInit: +(pm.renderer - pre.t0).toFixed(1), exposedAt: pm.exposed, menuVisible: pre.menuVisible, bootHidden: pre.bootHidden },
  afterPlay: { bootAt: m.track, firstRenderAt: m.firstRender, playableAt: m.playable,
    sceneBuild: seg('exposed', 'track'), firstRenderInclShaderCompile: seg('track', 'firstRender'), startRunAfterFirstFrame: seg('firstRender', 'playable') },
  wallClockPlayToPlayable: Date.now() - t0,
  pageReadyToMenu: pm.exposed, totalToPlayable: m.playable,
  programs: post.programs, calls: post.calls, tris: post.tris, running: post.running, bootHidden: post.bootHidden,
}, null, 1));
await b.close();
