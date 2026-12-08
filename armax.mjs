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
  const B={}; (p||window.__dbg.scene).traverse(o=>{if(o.isBone)B[o.name.replace(/^mixamorig/,'')]=o;});
  const V=p.position.constructor, v=new V(), v2=new V();
  // avatar local frame: p is the avatar root; convert world delta into root-local delta
  const localHand=(n)=>{B[n].getWorldPosition(v); p.worldToLocal(v); return v.clone();};
  const rig=window.__rig;
  const res={rig:Object.keys(rig||{}), };
  step(3); if(p)p.updateMatrixWorld(true);
  const axes=['x','y','z'];
  const probe=(boneName,handName)=>{
    const bone=B[boneName]; const base={x:bone.rotation.x,y:bone.rotation.y,z:bone.rotation.z};
    const out={};
    for(const ax of axes){
      bone.rotation[ax]=base[ax]+0.25; if(p)p.updateMatrixWorld(true);
      const h1=localHand(handName);
      bone.rotation[ax]=base[ax]-0.25; if(p)p.updateMatrixWorld(true);
      const h2=localHand(handName);
      bone.rotation[ax]=base[ax];
      out[ax]={d:+0.25.toFixed(2), dx:+(h1.x-h2.x).toFixed(3), dy:+(h1.y-h2.y).toFixed(3), dz:+(h1.z-h2.z).toFixed(3)};
    }
    if(p)p.updateMatrixWorld(true);
    return {base, out};
  };
  res.LA=probe('LeftArm','LeftHand');
  res.RA=probe('RightArm','RightHand');
  res.LFA=probe('LeftForeArm','LeftHand');
  res.RFA=probe('RightForeArm','RightHand');
  // current pose samples over the stride: rotation euler for arms, plus hand local pos and elbow local pos
  const samp=[];
  for(let k=0;k<12;k++){
    step(5); if(p)p.updateMatrixWorld(true);
    const hl=localHand('LeftHand'), hr=localHand('RightHand');
    const el=(()=>{B.LeftForeArm.getWorldPosition(v2);p.worldToLocal(v2);return v2.clone();})();
    const er=(()=>{B.RightForeArm.getWorldPosition(v2);p.worldToLocal(v2);return v2.clone();})();
    const shl=(()=>{B.LeftArm.getWorldPosition(v2);p.worldToLocal(v2);return v2.clone();})();
    samp.push({LA:[+B.LeftArm.rotation.x.toFixed(2),+B.LeftArm.rotation.y.toFixed(2),+B.LeftArm.rotation.z.toFixed(2)],
      RA:[+B.RightArm.rotation.x.toFixed(2),+B.RightArm.rotation.y.toFixed(2),+B.RightArm.rotation.z.toFixed(2)],
      LFA:[+B.LeftForeArm.rotation.x.toFixed(2),+B.LeftForeArm.rotation.y.toFixed(2),+B.LeftForeArm.rotation.z.toFixed(2)],
      handL:[+hl.x.toFixed(2),+hl.y.toFixed(2),+hl.z.toFixed(2)], handR:[+hr.x.toFixed(2),+hr.y.toFixed(2),+hr.z.toFixed(2)],
      elbowL:[+el.x.toFixed(2),+el.y.toFixed(2),+el.z.toFixed(2)], elbowR:[+er.x.toFixed(2),+er.y.toFixed(2),+er.z.toFixed(2)],
      shoulderL:[+shl.x.toFixed(2),+shl.y.toFixed(2),+shl.z.toFixed(2)]});
  }
  res.samples=samp;
  res.scale=(()=>{const bx=new (window.__dbg.scene.constructor)();return 1;})();
  res.height=(()=>{B.Head.getWorldPosition(v);return +v.y.toFixed(2);})();
  return res;
});
console.log(JSON.stringify(out,null,1));
b.disconnect();process.exit(0);
