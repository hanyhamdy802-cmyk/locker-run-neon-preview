import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
const settle = "const g=__g,S=g.S; g.startRun(7,0); S.run=true; for(let i=0;i<300;i++){S.invul=1e9;g.upd(1/60);} S.invul=0;S.pu.shield=0;S.pu.boostT=0; const bn=document.getElementById('banner'); if(bn) bn.style.visibility='hidden';";
await p.evaluate(new Function(settle + " __g.upd(1/60); __g.render(); return 0;"));
await p.screenshot({ path: '/downloads/rider_fix_L1.png' });
// neutral studio reference: same model, same build, environment lights whited out and dimmed
const st = await p.evaluate(new Function(settle + " const T=__g.THREE; __g.scene.traverse(o=>{ if(o.isLight && !o.layers.test(new T.Layers(1))) { o.intensity = o.intensity*0.25; o.color.setHex(0xffffff); } }); const L=new T.DirectionalLight(0xffffff, 2.0); L.position.set(1.5,4,3); L.layers.set(1); __g.scene.add(L); __g.upd(1/60); __g.render(); return {ok:1};"));
await p.screenshot({ path: '/downloads/rider_ref_neutral.png' });
console.log('shots ok');
await b.close(); process.exit(0);
