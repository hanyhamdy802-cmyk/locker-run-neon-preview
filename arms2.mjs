import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:250000});
const pg=await b.newPage();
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
  let L=null,Rr=null;
  (p||window.__dbg.scene).traverse(o=>{ if(o.isBone){ if(/LeftArm$/.test(o.name)) L=o; if(/RightArm$/.test(o.name)) Rr=o; } });
  const rows=[], shots=[];
  for(let k=0;k<8;k++){
    step(6);
    window.__silhouetteMask(); comp.render();
    rows.push({t:+(window.__runMode?window.__runMode.mixer.time:0).toFixed(3), L:+L.rotation.x.toFixed(3), R:+Rr.rotation.x.toFixed(3)});
    shots.push(c.toDataURL('image/jpeg',0.95));
  }
  // sample a full stride of bone values only, no rendering
  let mnL=9,mxL=-9,mnR=9,mxR=-9;
  for(let k=0;k<60;k++){ step(3); const l=L.rotation.x, r=Rr.rotation.x; if(l<mnL)mnL=l; if(l>mxL)mxL=l; if(r<mnR)mnR=r; if(r>mxR)mxR=r; }
  return {s:Math.round(S.s), rows, shots, range:{L:+(mxL-mnL).toFixed(3), R:+(mxR-mnR).toFixed(3), mnL:+mnL.toFixed(3), mxL:+mxL.toFixed(3), mnR:+mnR.toFixed(3), mxR:+mxR.toFixed(3)}};
});
res.shots.forEach((d,i)=>fs.writeFileSync('/downloads/shots/arm'+i+'.jpg',Buffer.from(d.split(',')[1],'base64')));
console.log('rows='+JSON.stringify(res.rows));
console.log('range='+JSON.stringify(res.range),'(radians; 0.5 rad = 28.6 deg)');
b.disconnect();process.exit(0);
