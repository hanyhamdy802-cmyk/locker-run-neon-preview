import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:60000});
await pg.waitForFunction(()=>!!window.__dbg&&!!window.__startLevel,{timeout:60000,polling:300}).catch(()=>{});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:120000,polling:500});
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer,T=window.__THREE;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<330;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  const cv=document.createElement('canvas'); cv.width=412; cv.height=915; const cx=cv.getContext('2d',{willReadFrequently:true});
  const grab=()=>{ cx.drawImage(c,0,0); return cx.getImageData(0,0,412,915).data; };
  const mean=(d,x0,y0,x1,y1)=>{let s=0,n=0;for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2){const i=(y*412+x)*4;s+=(d[i]+d[i+1]+d[i+2])/3;n++;}return s/n;};
  const diff=(a,b2,x0,y0,x1,y1)=>{let s=0,n=0;for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2){const i=(y*412+x)*4;s+=Math.abs((a[i]+a[i+1]+a[i+2])-(b2[i]+b2[i+1]+b2[i+2]))/3;n++;}return s/n;};
  comp.render(); const base=grab();
  const targets=[]; g.scene.traverse(o=>{ if(o.isLight) targets.push({o,label:'LIGHT '+(o.type||'')+(o.name?'/'+o.name:'')+' i='+(o.intensity!==undefined?o.intensity:'')}); });
  for(const ch of g.scene.children) if(!ch.isLight) targets.push({o:ch,label:'CHILD '+(ch.name||ch.type)+' '+(ch.geometry?ch.geometry.type:'')});
  const res=[];
  for(const t of targets){ const v=t.o.visible; t.o.visible=false; comp.render(); const d2=grab(); t.o.visible=v;
    res.push({label:t.label, inOval:+diff(base,d2,120,620,300,820).toFixed(2), outLeft:+diff(base,d2,0,620,110,820).toFixed(2), boxMean:+mean(d2,120,620,300,820).toFixed(1)}); }
  return {baseOval:+mean(base,120,620,300,820).toFixed(1), baseLeft:+mean(base,0,620,110,820).toFixed(1), res};
});
console.log('base mean in oval region', out.baseOval, '| left of it', out.baseLeft);
out.res.sort((a,b)=>b.inOval-a.inOval);
for(const r of out.res.slice(0,10)) console.log(JSON.stringify(r));
b.disconnect();process.exit(0);
