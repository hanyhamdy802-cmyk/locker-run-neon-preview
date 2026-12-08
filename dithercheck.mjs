import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:45000});
console.log('scripts', await pg.evaluate(()=>[...document.scripts].map(s=>s.src.split('/').pop()).join(',')));
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<240;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  window.__silhouetteMask();comp.render();
  const cv=document.createElement('canvas'); cv.width=412; cv.height=915; const cx=cv.getContext('2d',{willReadFrequently:true});
  cx.drawImage(c,0,0); const d=cx.getImageData(0,700,412,1).data; const line=[]; for(let x=0;x<412;x+=20){const i=x*4; line.push(Math.round((d[i]+d[i+1]+d[i+2])/3));}
  return {img:c.toDataURL('image/jpeg',0.92), line};
});
fs.writeFileSync('/downloads/shots/dither-L1.jpg',Buffer.from(out.img.split(',')[1],'base64'));
console.log('y=700:', out.line.join(' '));
b.disconnect();process.exit(0);
