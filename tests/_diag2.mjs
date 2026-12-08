import { open } from './lib.mjs';
const { b, p } = await open();
for (const skip of [0, 8000]) console.log(skip, JSON.stringify(await p.evaluate((skip) => { const g = __g; let rej = 0, fail = 0, t0 = performance.now(); for (let s = 1; s <= 100; s++) { g.trackChain(s, 50, skip); const st = g.trackStats(); rej += st.rejects; fail += st.rejectFails; } return { rej, fail, ms: Math.round(performance.now() - t0) }; }, skip)));
await b.close();
