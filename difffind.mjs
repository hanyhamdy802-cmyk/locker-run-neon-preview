import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.reload({waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{if(window.__dbg){window.__dbg.renderer.setSize(8,8);window.__dbg.composer.setSize(8,8);}});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:120000,polling:500});
const out=await pg.evaluate(()=>{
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
  g.scene.traverse(o=>{ if(!(o.isMesh||o.isInstancedMesh)) return; let p=o; while(p){ if(!p.visible) return; p=p.parent; } o.getWorldPosition(pv); const d=pv.distanceTo(g.player.position); if(d<25) cands.push({o,d:+d.toFixed(1),mat:o.material&&o.material.type,geo:o.geometry&&o.geometry.type}); });
  const res=[];
  for(const cd of cands){ cd.o.visible=false; comp.render(); const d2=grab(); cd.o.visible=true;
    const a=boxMean(d2,150,620,300,800), bb=boxMean(d2,10,620,120,800);
    const a0=boxMean(base,150,620,300,800), b0=boxMean(base,10,620,120,800);
    res.push({geo:cd.geo,mat:cd.mat,d:cd.d, dA:+(a-a0).toFixed(2), dB:+(bb-b0).toFixed(2)}); }
  return {baseA:+boxMean(base,150,620,300,800).toFixed(1), baseB:+boxMean(base,10,620,120,800).toFixed(1), n:cands.length, res};
});
console.log('base inside box A', out.baseA, 'outside B', out.baseB, 'candidates', out.n);
out.res.sort((x,y)=>Math.abs(y.dA)-Math.abs(x.dA));
for(const r of out.res.slice(0,8)) console.log(JSON.stringify(r));
b.disconnect();process.exit(0);
