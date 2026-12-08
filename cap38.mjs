import puppeteer from 'puppeteer-core';
import fs from 'fs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.reload({waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{window.__outlineOn=false;if(window.__dbg){window.__dbg.bloomPass.enabled=false;window.__dbg.renderer.setSize(8,8);window.__dbg.composer.setSize(8,8);}});
const src=await pg.evaluate(()=>[...document.querySelectorAll('script[src]')].map(s=>s.src.split('/').pop()));
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
try{await pg.waitForFunction(()=>(window.__avatar&&window.__avatar.ready)||window.__avatar&&window.__avatar.err,{timeout:120000,polling:500});}catch(e){console.log('NOT READY');}
const st=await pg.evaluate(()=>({file:window.__playerFile||null,parts:window.__playerParts||null,err:(window.__avatar&&window.__avatar.err)||null,clips:(window.__runMode&&window.__runMode.clips)||null,av:!!(window.__avatar&&window.__avatar.ready)}));
console.log('scripts',JSON.stringify(src));console.log('state',JSON.stringify(st));
if(!st.av){b.disconnect();process.exit(2);}
await pg.evaluate(()=>{window.__outlineOn=true;window.__dbg.bloomPass.enabled=true;window.__g.advance(40);});
const r=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,c=window.__dbg.renderer.domElement,comp=window.__dbg.composer;
  const shoot=()=>{window.__dbg.renderer.setPixelRatio(1);window.__dbg.renderer.setSize(412,915,false);comp.setSize(412,915);
    comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
    window.__silhouetteMask();comp.render();return c.toDataURL('image/jpeg',0.93).split(',')[1];};
  S.paused=true;
  const run=shoot();
  const slides=[];
  for(let i=0;i<10;i++){S.paused=false;S.invul=1e9;if(i===0)g.act.down();g.upd(1/12);S.paused=true;
    if(i===1||i===3||i===5)slides.push({i,slide:+S.slide.toFixed(2),img:shoot()});}
  return {run,slides};
});
console.log("KEYS", JSON.stringify(r&&Object.keys(r)), typeof r.run, (r.run||"").slice(0,40));
fs.writeFileSync("/downloads/shots/t38-run.jpg",Buffer.from((r.run||"").split(",")[1]||"","base64"));
r.slides.forEach(s=>fs.writeFileSync(`/downloads/shots/t38-slide-${s.i}.jpg`,Buffer.from(s.img.split(',')[1],'base64')));
console.log('slides',JSON.stringify(r.slides.map(s=>({i:s.i,slide:s.slide}))));
b.disconnect();process.exit(0);
