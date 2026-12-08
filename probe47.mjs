import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
const settle = "const g=__g,S=g.S; g.startRun(7,0); S.run=true; for(let i=0;i<300;i++){S.invul=1e9;g.upd(1/60);} S.invul=0;S.pu.shield=0;S.pu.boostT=0; const bn=document.getElementById('banner'); if(bn) bn.style.visibility='hidden';";
const shoot = async (name, extra) => { await p.evaluate(new Function(settle + " " + extra + " __g.upd(1/60); __g.render(); return {s:Math.round(__g.S.s)};")); await p.screenshot({ path: '/downloads/' + name + '.png' }); console.log('shot', name); };
await shoot('jacket_D_exp100', "const g=__g; g.renderer.toneMappingExposure=1.0;");
await shoot('jacket_E_dirlightwhite', "const g=__g; g.renderer.toneMappingExposure=1.15; g.scene.traverse(o=>{ if(o.isDirectionalLight){ o.color.setHex(0xffffff); } });");
await shoot('jacket_F_both', "const g=__g; g.renderer.toneMappingExposure=1.0; g.scene.traverse(o=>{ if(o.isDirectionalLight){ o.color.setHex(0xffffff); } if(o.isPointLight) o.intensity=Math.min(o.intensity,14); if(o.isSpotLight) o.intensity=Math.min(o.intensity,12); });");
await b.close(); process.exit(0);
