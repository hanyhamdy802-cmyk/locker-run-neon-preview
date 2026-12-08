import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
const settle = "const g=__g,S=g.S; g.startRun(7,0); S.run=true; for(let i=0;i<300;i++){S.invul=1e9;g.upd(1/60);} S.invul=0;S.pu.shield=0;S.pu.boostT=0; const bn=document.getElementById('banner'); if(bn) bn.style.visibility='hidden';";
const shoot = async (name, extra) => { const st = await p.evaluate(new Function(settle + " " + extra + " __g.upd(1/60); __g.render(); return {s:Math.round(__g.S.s)};")); await p.screenshot({ path: '/downloads/' + name + '.png' }); console.log('shot', name, JSON.stringify(st)); };
await shoot('jacket_G_neutralfill', "const g=__g,T=g.THREE; const L=new T.DirectionalLight(0xffffff, 2.2); L.position.set(2,6,4); L.layers.set(1); g.player.traverse(o=>{ if(o.isMesh) o.layers.enable(1); }); g.scene.add(L); window.__fill=L; g.render();");
await shoot('jacket_H_neutralfill_strong', "window.__fill.intensity=4.0; __g.render();");
await b.close(); process.exit(0);
