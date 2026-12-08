import { open } from './tests/lib.mjs';
const t0 = Date.now();
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
const loadMs = Date.now() - t0;
const info = await p.evaluate(() => { const g = __g, S = g.S;
  g.startRun(7,0); S.run = true; for (let i=0;i<300;i++){ S.invul=1e9; g.upd(1/60); }
  S.invul=0;S.pu.shield=0;S.pu.boostT=0; const bn=document.getElementById('banner'); if(bn) bn.style.visibility='hidden';
  const r0 = performance.now(); g.render(); const firstMs = performance.now() - r0;
  let meshes=0, tris=0; g.player.traverse(o=>{ if(o.isMesh){ meshes++; const gg=o.geometry; if(gg && gg.attributes.position) tris += (gg.index? gg.index.count : gg.attributes.position.count)/3; } });
  return { firstRenderMs: +firstMs.toFixed(0), riderMeshes: meshes, riderTris: Math.round(tris), ready: !!(window.__avatar && window.__avatar.ready) }; });
await p.screenshot({ path: '/downloads/rider_man_glb_L1.png' });
console.log(JSON.stringify({ loadMs, ...info }));
await b.close(); process.exit(0);
