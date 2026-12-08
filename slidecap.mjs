import puppeteer from 'puppeteer-core';
import fs from 'fs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const FD='/tmp/slidecap'; fs.rmSync(FD,{recursive:true,force:true}); fs.mkdirSync(FD,{recursive:true});
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.reload({waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{window.__outlineOn=false;if(window.__dbg){window.__dbg.bloomPass.enabled=false;window.__dbg.renderer.setSize(8,8);window.__dbg.composer.setSize(8,8);}});
const src=await pg.evaluate(()=>[...document.querySelectorAll('script[src]')].map(s=>s.src.split('/').pop()));
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
try{await pg.waitForFunction(()=>(window.__avatar&&window.__avatar.ready)||window.__playerPartsErr,{timeout:120000,polling:500});}catch(e){console.log('NOT READY');}
const st=await pg.evaluate(()=>({parts:window.__playerParts||null,perr:window.__playerPartsErr||null,clips:(window.__runMode&&window.__runMode.clips)||null,av:!!(window.__avatar&&window.__avatar.ready)}));
console.log('scripts',JSON.stringify(src)); console.log('state',JSON.stringify(st));
if(!st.av){b.disconnect();process.exit(2);}
await pg.evaluate(()=>{window.__outlineOn=true;window.__dbg.bloomPass.enabled=true;window.__g.advance(20);});
const r=await pg.evaluate((N)=>{
  const g=window.__g,S=g.S,c=window.__dbg.renderer.domElement,comp=window.__dbg.composer,cam=comp.passes[0].camera;
  const RW=176,RH=391;
  comp.passes[0].camera.aspect=412/915; comp.passes[0].camera.updateProjectionMatrix();
  const frames=[],stills=[],marks=[];
  for(let i=0;i<N;i++){
    S.paused=false;S.invul=1e9;
    if(i===20)g.act.down();
    g.upd(1/12); S.paused=true;
    window.__dbg.renderer.setPixelRatio(1); window.__dbg.renderer.setSize(RW,RH,false); comp.setSize(RW,RH);
    window.__silhouetteMask();comp.render();
    frames.push(c.toDataURL('image/jpeg',0.9).split(',')[1]);
    marks.push({i,slide:+S.slide.toFixed(2),pitch:window.__slidePose?window.__slidePose.pitch:null});
    if(i>=21&&i<=26&&(i%2===1)){
      window.__dbg.renderer.setSize(412,915,false); comp.setSize(412,915);
      window.__silhouetteMask();comp.render();
      stills.push({i,img:c.toDataURL('image/jpeg',0.92).split(',')[1]});
    }
  }
  return {frames,stills,marks};
},72);
r.frames.forEach((d,k)=>fs.writeFileSync(`${FD}/c${String(k).padStart(4,'0')}.jpg`,Buffer.from(d,'base64')));
r.stills.forEach(s=>fs.writeFileSync(`${FD}/still-${s.i}.jpg`,Buffer.from(s.img,'base64')));
console.log('frames',r.frames.length,'stills',r.stills.map(s=>s.i).join(','));
console.log('marks',JSON.stringify(r.marks.filter(m=>m.i>=18&&m.i<=30)));
b.disconnect();process.exit(0);
