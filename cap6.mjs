import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.reload({waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{window.__outlineOn=false;if(window.__dbg){window.__dbg.bloomPass.enabled=false;window.__dbg.renderer.setSize(8,8);window.__dbg.composer.setSize(8,8);}});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
try{await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:120000,polling:500});}catch(e){console.log('NOT READY');}
await pg.evaluate(()=>{window.__outlineOn=true;window.__dbg.bloomPass.enabled=true;});
for(const L of [1,2,3,4,5,6]){
  const u=await pg.evaluate((L)=>{
    const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement;
    window.__startLevel(L); S.paused=true; S.invul=1e9;
    for(let i=0;i<260;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
    comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
    window.__dbg.renderer.setPixelRatio(1);window.__dbg.renderer.setSize(412,915,false);comp.setSize(412,915);
    window.__silhouetteMask();comp.render();
    const walls=(g.ents||[]).filter(e=>e.type==='wall').slice(0,2).map(e=>e.m&&e.m.children&&e.m.children[0]?e.m.children[0].material.color.getHexString():'?');
    return {img:c.toDataURL('image/jpeg',0.92),s:Math.round(S.s),walls};
  },L);
  fs.writeFileSync(`/downloads/shots/lvl${L}.jpg`,Buffer.from(u.img.split(',')[1],'base64'));
  console.log('L'+L, 's='+u.s, 'wallColours', JSON.stringify(u.walls));
}
const sl=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<60;i++){S.paused=false;S.invul=1e9;if(i===40)g.act.down();g.upd(1/60);S.paused=true;}
  window.__silhouetteMask();comp.render();return c.toDataURL('image/jpeg',0.92);
});
fs.writeFileSync('/downloads/shots/slide-arms.jpg',Buffer.from(sl.split(',')[1],'base64'));
console.log('done');
b.disconnect();process.exit(0);
