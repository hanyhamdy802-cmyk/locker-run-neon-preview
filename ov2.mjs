import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.reload({waitUntil:'load',timeout:60000});
const src=await pg.evaluate(()=>[...document.scripts].map(s=>s.src).join('|'));
await pg.evaluate(()=>{if(window.__dbg){window.__dbg.renderer.setSize(8,8);window.__dbg.composer.setSize(8,8);}});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:120000,polling:500});
const cen=await pg.evaluate(()=>{ const g=window.__g,S=g.S,res=[];
  for(let L=1;L<=6;L++){ window.__entSeen=new Set(); window.__startLevel(L); S.paused=true; const s0=S.s; let st=0;
    while(st<12000 && S.s-s0<2500){ S.paused=false;S.invul=1e9; for(let i=0;i<100;i++) g.upd(1/60); S.paused=true; st+=100; }
    const byType={}; for(const k of window.__entSeen){ const t=k.split('|')[0]; byType[t]=(byType[t]||0)+1; }
    res.push({L,dist:Math.round(S.s-s0),coins:byType.coin||0}); }
  return res; });
console.log('bundle', src.split('/').pop());
console.log(cen.map(r=>'L'+r.L+' '+r.coins+' coins/'+r.dist+'m').join(' | '));
const shot=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer,T=window.__THREE;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<300;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  const cv=document.createElement('canvas'); cv.width=412; cv.height=915; const cx=cv.getContext('2d',{willReadFrequently:true});
  const grab=()=>{ cx.drawImage(c,0,0); return cx.getImageData(0,0,412,915).data; };
  comp.render(); const base=grab();
  const boxMean=(d,x0,y0,x1,y1)=>{let s=0,n=0;for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2){const i=(y*412+x)*4;s+=(d[i]+d[i+1]+d[i+2])/3;n++;}return s/n;};
  const cands=[]; const pv=new T.Vector3();
  g.scene.traverse(o=>{ if(!(o.isMesh||o.isInstancedMesh)) return; let p=o; while(p){ if(!p.visible) return; p=p.parent; } o.getWorldPosition(pv); if(pv.distanceTo(g.player.position)<25) cands.push(o); });
  const scored=[];
  for(const o of cands){ o.visible=false; comp.render(); const d2=grab(); o.visible=true;
    scored.push({o, dA:+(boxMean(d2,150,620,300,800)-boxMean(base,150,620,300,800)).toFixed(2)}); }
  scored.sort((a,b)=>Math.abs(b.dA)-Math.abs(a.dA));
  const top=scored[0];
  const wp=new T.Vector3(); top.o.getWorldPosition(wp);
  const m=top.o.material;
  const info={dA:top.dA, geo:top.o.geometry.type, verts:top.o.geometry.attributes&&top.o.geometry.attributes.position?top.o.geometry.attributes.position.count:0,
    mat:m.type, col:m.color?m.color.getHexString():'', op:m.opacity, blend:m.blending, map:m.map?[m.map.image.width,m.map.image.height]:null,
    ro:top.o.renderOrder, pos:[+wp.x.toFixed(1),+wp.y.toFixed(1),+wp.z.toFixed(1)], scale:[+top.o.scale.x.toFixed(2),+top.o.scale.y.toFixed(2),+top.o.scale.z.toFixed(2)], parentChain:(()=>{let ch=[],o=top.o;while(o&&o!==g.scene){ch.push(o.name||o.type);o=o.parent;}return ch.join('<');})()};
  top.o.visible=false; comp.render(); const hid=c.toDataURL('image/jpeg',0.92); top.o.visible=true;
  // also: hide the two next-biggest
  const others=scored.slice(1,3).map(s=>s.o); others.forEach(o=>o.visible=false); comp.render(); const hid3=c.toDataURL('image/jpeg',0.92); others.forEach(o=>o.visible=true);
  return {info, hid, hid3, top3:scored.slice(0,3).map(s=>({dA:s.dA,mat:s.o.material&&s.o.material.type,geo:s.o.geometry&&s.o.geometry.type}))};
});
console.log('top culprit', JSON.stringify(shot.info));
console.log('top3', JSON.stringify(shot.top3));
fs.writeFileSync('/downloads/shots/oval-hid1.jpg',Buffer.from(shot.hid.split(',')[1],'base64'));
fs.writeFileSync('/downloads/shots/oval-hid3.jpg',Buffer.from(shot.hid3.split(',')[1],'base64'));
b.disconnect();process.exit(0);
