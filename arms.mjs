import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:250000});
const pg=await b.newPage();
const errs=[]; pg.on('pageerror',e=>errs.push(String(e.message).slice(0,140)));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
await new Promise(r=>setTimeout(r,2500));
const res=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  R.setPixelRatio(1); R.setSize(412,915,false); comp.setSize(412,915);
  comp.passes[0].camera.aspect=412/915; comp.passes[0].camera.updateProjectionMatrix(); S.paused=true;
  const step=(n)=>{ for(let i=0;i<n;i++){ S.paused=false; g.upd(1/60); S.paused=true; } };
  let guard=0; while(guard++<800 && S.s<60) step(4);
  const p=g.playerRef&&g.playerRef();
  const bones=[]; (p||window.__dbg.scene).traverse(o=>{ if(o.isBone && /arm|shoulder|clav/i.test(o.name)) bones.push(o); });
  const names=bones.map(o=>o.name).slice(0,12);
  const runMode=window.__runMode?{clip:window.__runMode.clip,clips:window.__runMode.clips}:null;
  const shots=[], rot=[];
  for(let k=0;k<4;k++){
    step(6);
    window.__silhouetteMask(); comp.render();
    shots.push(c.toDataURL('image/jpeg',0.95));
    rot.push(bones.slice(0,6).map(o=>+o.rotation.x.toFixed(3)));
    if(window.__runMode&&window.__runMode.mixer) rot[rot.length-1].push(+window.__runMode.mixer.time.toFixed(3));
  }
  return {s:Math.round(S.s), names, runMode, shots, rot};
});
res.shots.forEach((d,i)=>fs.writeFileSync('/downloads/shots/arm'+i+'.jpg',Buffer.from(d.split(',')[1],'base64')));
console.log('s='+res.s,'runMode='+JSON.stringify(res.runMode));
console.log('bones='+JSON.stringify(res.names));
console.log('rot='+JSON.stringify(res.rot));
console.log('errors='+errs.length,errs.slice(0,1));
b.disconnect();process.exit(0);
