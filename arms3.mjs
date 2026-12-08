import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:250000});
const pg=await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
await new Promise(r=>setTimeout(r,2500));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S;
  S.paused=true;
  const step=(n)=>{for(let i=0;i<n;i++){S.paused=false;g.upd(1/60);S.paused=true;}};
  let guard=0; while(guard++<800&&S.s<60) step(4);
  const p=g.playerRef&&g.playerRef();
  const B={};
  (p||window.__dbg.scene).traverse(o=>{ if(o.isBone) B[o.name.replace(/^mixamorig/,'')]=o; });
  const names=Object.keys(B);
  const three=window.__dbg.scene.constructor;
  const v=new (window.__dbg.scene.position.constructor)();
  const handY=n=>{B[n].getWorldPosition(v);return v.y;};
  let elbL=[],elbR=[],hL=[],hR=[],hipY=[];
  for(let k=0;k<60;k++){
    step(3);
    if(p) p.updateMatrixWorld(true);
    elbL.push(B.LeftForeArm.rotation.x); elbR.push(B.RightForeArm.rotation.x);
    hL.push(handY('LeftHand')); hR.push(handY('RightHand'));
    hipY.push(handY('Hips'));
  }
  const rng=a=>+(Math.max(...a)-Math.min(...a)).toFixed(3);
  const mean=a=>+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(3);
  // hand height above hips, in metres, as fraction of hip world Y
  const rel=(h,i)=>+(h[i]-hipY[i]).toFixed(3);
  const rels=a=>a.map((y,i)=>y-hipY[i]);
  return {bones:names.filter(n=>/Arm|Hand|Shoulder|Spine/.test(n)),
    clip:window.__runMode?window.__runMode.clipName||'':null,
    elbowRange:{L:rng(elbL),R:rng(elbR)}, elbowMean:{L:mean(elbL),R:mean(elbR)},
    handAboveHips:{Lmin:+Math.min(...rels(hL)).toFixed(3),Lmax:+Math.max(...rels(hL)).toFixed(3),Rmin:+Math.min(...rels(hR)).toFixed(3),Rmax:+Math.max(...rels(hR)).toFixed(3)},
    hipY:mean(hipY), headTopY:mean([handY('Head')])};
});
console.log(JSON.stringify(out,null,1));
b.disconnect();process.exit(0);
