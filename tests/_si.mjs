import { open } from './lib.mjs';
const { b, p } = await open();
console.log(JSON.stringify(await p.evaluate(()=>{ const g=__g; const out=[]; for(let seed=1000;seed<1010;seed++){ const {pts}=g.trackChain(seed,50,8000); let best=null; for(let i=0;i<pts.length;i+=2) for(let j=0;j<i-40;j+=2){ const d=pts[j].p.distanceTo(pts[i].p); if(d<5&&(!best||d<best.d)) best={d:+d.toFixed(2),i,j,ki:pts[i].kind,kj:pts[j].kind,dy:+(pts[i].p.y-pts[j].p.y).toFixed(1)}; } out.push(best);} return out; })));
await b.close();
