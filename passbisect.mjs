import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<200;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  window.__silhouetteMask();comp.render();
  const res={base:c.toDataURL('image/jpeg',0.9), names:comp.passes.map(p=>p.constructor.name), off:{}};
  comp.passes.forEach((p,i)=>{ if(i===0) return; const was=p.enabled; p.enabled=false; comp.render(); res.off[i]=c.toDataURL('image/jpeg',0.9); p.enabled=was; });
  return res;
});
console.log('passes', JSON.stringify(out.names));
fs.writeFileSync('/downloads/shots/pb-base.jpg',Buffer.from(out.base.split(',')[1],'base64'));
for(const k of Object.keys(out.off)) fs.writeFileSync('/downloads/shots/pb-off'+k+'.jpg',Buffer.from(out.off[k].split(',')[1],'base64'));
b.disconnect();process.exit(0);
