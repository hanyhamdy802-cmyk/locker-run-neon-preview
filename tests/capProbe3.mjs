import { open } from './lib.mjs';
const { b, p } = await open({ w: 1080, h: 1920 });
await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 0); S.run = true; S.invul = 999;
  const bn = document.getElementById("banner"); bn.classList.remove("show"); bn.style.visibility = "hidden";
  window.__step = () => { const t0 = performance.now(); S.invul = 999; g.upd(1 / 60); g.upd(1 / 60); g.render(); return performance.now() - t0; };
  for (let k = 0; k < 20; k++) window.__step();
});
const res = [];
for (let i = 0; i < 5; i++) {
  const t0 = Date.now();
  const inner = await p.evaluate(() => window.__step());
  const t1 = Date.now();
  await p.screenshot({ path: `/tmp/n${i}.jpg`, type: 'jpeg', quality: 95 });
  const t2 = Date.now();
  res.push({ pageMs: +inner.toFixed(0), rtt: t1 - t0, shot: t2 - t1, total: t2 - t0 });
}
console.log(JSON.stringify(res));
console.log('median total ms', res.map(r => r.total).sort((a, b) => a - b)[2]);
await b.close();
