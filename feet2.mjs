import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:600000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
console.log('ready',await pg.evaluate(()=>!!(window.__avatar&&window.__avatar.ready)));
async function grab(file){
 const r=await pg.evaluate((W,H)=>{
  const g=window.__g,S=g.S,c=window.__dbg.renderer.domElement,cam=window.__dbg.composer.passes[0].camera;
  window.__dbg.renderer.setPixelRatio(1);window.__dbg.renderer.setSize(W,H,true);window.__dbg.composer.setSize(W,H);
  cam.aspect=W/H;cam.updateProjectionMatrix();
  S.paused=false;S.invul=1e9;for(let k=0;k<6;k++){S.invul=1e9;g.upd(1/16);}S.paused=true;
  const pl=g.player.position,f=g.sample(S.s),saved={p:cam.position.clone(),q:cam.quaternion.clone(),up:cam.up.clone(),fov:cam.fov};
  cam.position.copy(pl).addScaledVector(f.R,2.0).addScaledVector(f.U,.42).addScaledVector(f.F,-.3);
  cam.up.set(0,1,0);cam.lookAt(pl.x,pl.y+.18,pl.z);cam.fov=50;cam.updateProjectionMatrix();
  window.__silhouetteMask();window.__composer.render();
  const url=c.toDataURL('image/jpeg',0.94);
  cam.position.copy(saved.p);cam.quaternion.copy(saved.q);cam.up.copy(saved.up);cam.fov=saved.fov;cam.updateProjectionMatrix();
  return url;
 },412,915);
 fs.writeFileSync('/downloads/shots/'+file,Buffer.from(r.split(',')[1],'base64'));console.log('shot',file);
}
await grab('t36-foot-a.jpg');await grab('t36-foot-b.jpg');await grab('t36-foot-c.jpg');
b.disconnect();process.exit(0);
