import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.reload({waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{if(window.__dbg){window.__dbg.renderer.setSize(8,8);window.__dbg.composer.setSize(8,8);}});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:120000,polling:500});
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,T=window.__THREE;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<300;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  window.__dbg.renderer.setPixelRatio(1);window.__dbg.renderer.setSize(412,915,false);comp.setSize(412,915);
  const ctx=document.createElement('canvas'); ctx.width=412; ctx.height=915; const cx=ctx.getContext('2d',{willReadFrequently:true});
  const stats=()=>{ cx.drawImage(c,0,0); const A=cx.getImageData(150,640,130,140).data, B=cx.getImageData(40,640,90,140).data;
    const mean=d=>{let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];return +(s/(d.length/4)/3).toFixed(1);};
    return {A:mean(A),B:mean(B),ratio:+(mean(A)/Math.max(1,mean(B))).toFixed(3)}; };
  const base=(comp.render(),stats());
  const list=[]; for(const ch of g.scene.children) list.push({obj:ch,name:ch.name||ch.type});
  const res=[];
  for(const it of list){ const v=it.obj.visible; it.obj.visible=false; comp.render(); const s=stats(); it.obj.visible=v; res.push({name:it.name, A:s.A, B:s.B, ratio:s.ratio}); }
  return {base, res};
});
console.log('BASE', JSON.stringify(out.base));
out.res.sort((a,b)=>Math.abs(b.ratio-out.base.ratio)-Math.abs(a.ratio-out.base.ratio));
for(const r of out.res.slice(0,10)) console.log(JSON.stringify(r));
b.disconnect();process.exit(0);
