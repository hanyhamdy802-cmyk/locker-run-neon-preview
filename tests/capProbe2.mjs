import { open } from './lib.mjs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 0); S.run = true; S.invul = 999;
  const bn = document.getElementById("banner"); bn.classList.remove("show"); bn.style.visibility = "hidden";
  window.__t = [];
  window.__step = () => { const t0 = performance.now(); S.invul = 999; g.upd(1 / 60); g.upd(1 / 60); g.render(); return performance.now() - t0; };
  for (let k = 0; k < 30; k++) window.__step();
});
for (let i = 0; i < 6; i++) {
  const t0 = Date.now();
  const inner = await p.evaluate(() => window.__step());
  const t1 = Date.now();
  await p.screenshot({ path: `/tmp/t${i}.jpg`, type: 'jpeg', quality: 95 });
  const t2 = Date.now();
  console.log(`frame ${i}: page step ${inner.toFixed(0)} ms, evaluate round trip ${t1 - t0} ms, screenshot ${t2 - t1} ms`);
}
await b.close();
