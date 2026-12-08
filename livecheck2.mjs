import puppeteer from 'puppeteer-core';
import fs from 'fs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:600000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.reload({waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{window.__outlineOn=false;if(window.__dbg){window.__dbg.bloomPass.enabled=false;window.__dbg.renderer.setSize(8,8);window.__dbg.composer.setSize(8,8);}});
const src=await pg.evaluate(()=>[...document.querySelectorAll('script[src]')].map(s=>s.src.split('/').pop()));
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
try{await pg.waitForFunction(()=>(window.__avatar&&window.__avatar.ready)||window.__playerPartsErr,{timeout:80000,polling:500});}catch(e){console.log('NOT READY');}
const st=await pg.evaluate(()=>({parts:window.__playerParts||null,perr:window.__playerPartsErr||null,clips:(window.__runMode&&window.__runMode.clips)||null,clip:window.__runMode&&window.__runMode.clip,av:!!(window.__avatar&&window.__avatar.ready)}));
console.log('scripts',JSON.stringify(src));console.log('state',JSON.stringify(st));
await pg.evaluate(()=>{window.__outlineOn=true;window.__dbg.bloomPass.enabled=true;window.__g.advance(30);});
await sleep(2500);
async function grab(file,view){
 const r=await pg.evaluate((view,W,H)=>{
  const g=window.__g,S=g.S,c=window.__dbg.renderer.domElement,cam=window.__dbg.composer.passes[0].camera;
  window.__dbg.renderer.setPixelRatio(1);window.__dbg.renderer.setSize(W,H,true);window.__dbg.composer.setSize(W,H);
  cam.aspect=W/H;cam.updateProjectionMatrix();
  const pl=g.player.position,f=g.sample(S.s),saved={p:cam.position.clone(),q:cam.quaternion.clone(),up:cam.up.clone(),fov:cam.fov};
  if(view==='feet'){cam.position.copy(pl).addScaledVector(f.F,1.9).addScaledVector(f.R,.9).addScaledVector(f.U,.55);cam.up.set(0,1,0);cam.lookAt(pl.x,pl.y+.35,pl.z);cam.fov=60;cam.updateProjectionMatrix();}
  if(view==='front'){cam.position.copy(pl).addScaledVector(f.F,-3.0).addScaledVector(f.R,1.4).addScaledVector(f.U,1.3);cam.up.set(0,1,0);cam.lookAt(pl.x,pl.y+.85,pl.z);cam.updateProjectionMatrix();}
  window.__silhouetteMask();window.__composer.render();
  const url=c.toDataURL('image/jpeg',0.94);
  cam.position.copy(saved.p);cam.quaternion.copy(saved.q);cam.up.copy(saved.up);cam.fov=saved.fov;cam.updateProjectionMatrix();
  return {url,slide:+S.slide.toFixed(2),y:+S.y.toFixed(2)};
 },view,412,915);
 fs.writeFileSync('/downloads/shots/'+file,Buffer.from(r.url.split(',')[1],'base64'));
 console.log('shot',file,JSON.stringify({slide:r.slide,y:r.y}));
}
await grab('t36-play.jpg','play');
await grab('t36-feet.jpg','feet');
b.disconnect();process.exit(0);
