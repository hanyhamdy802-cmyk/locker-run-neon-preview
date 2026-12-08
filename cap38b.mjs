import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
const shoot=async()=>pg.evaluate(()=>{const c=window.__dbg.renderer.domElement,comp=window.__dbg.composer;
  window.__dbg.renderer.setPixelRatio(1);window.__dbg.renderer.setSize(412,915,false);comp.setSize(412,915);
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  window.__silhouetteMask();comp.render();return c.toDataURL('image/jpeg',0.93);});
const step=async(n,slideAt)=>pg.evaluate((n,slideAt)=>{const S=window.__g.S,g=window.__g;const out=[];
  for(let i=0;i<n;i++){S.paused=false;S.invul=1e9;if(i===slideAt)g.act.down();g.upd(1/12);S.paused=true;out.push(+S.slide.toFixed(2));}return out;},n,slideAt);
await pg.evaluate(()=>{window.__outlineOn=true;window.__dbg.bloomPass.enabled=true;window.__startLevel(1);window.__g.advance(30);});
console.log('state',JSON.stringify(await pg.evaluate(()=>({av:!!(window.__avatar&&window.__avatar.ready),file:window.__playerFile}))));
const r1=await shoot(); fs.writeFileSync('/downloads/shots/t38-run.jpg',Buffer.from(r1.split(',')[1],'base64'));
console.log('marks',JSON.stringify(await step(3,0)));
for(const k of [1,2,3]){
  const u=await shoot(); fs.writeFileSync(`/downloads/shots/t38-slide-${k}.jpg`,Buffer.from(u.split(',')[1],'base64'));
  console.log('frame',k,'slide',JSON.stringify(await pg.evaluate(()=>+window.__g.S.slide.toFixed(2))));
  if(k<3) await step(2,-1);
}
b.disconnect();process.exit(0);
