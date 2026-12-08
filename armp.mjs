import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:250000});
const pg=await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
await new Promise(r=>setTimeout(r,2500));
const res=await pg.evaluate((PARAMS)=>{
  const g=window.__g,S=g.S;
  S.paused=true;
  const step=(n)=>{for(let i=0;i<n;i++){S.paused=false;g.upd(1/60);S.paused=true;}};
  let guard=0; while(guard++<800&&S.s<60) step(4);
  const p=g.playerRef&&g.playerRef();
  const B={}; (p||window.__dbg.scene).traverse(o=>{if(o.isBone)B[o.name.replace(/^mixamorig/,'')]=o;});
  const V=p.position.constructor, va=new V(), vb=new V(), vc=new V();
  const loc=(bone)=>{bone.getWorldPosition(vc);const t=vc.clone();p.worldToLocal(t);return t;};
  const X=new V(1,0,0), Z=new V(0,0,1);
  const QC=(p.quaternion||B.LeftArm.quaternion).constructor;
  const qtmp=new QC(), qinv=new QC(), qd=new QC();
  // rotate a bone about an avatar-local axis
  const rotBone=(bone,axisLocal,angle)=>{
    if(!angle) return;
    const axisWorld=axisLocal.clone().applyQuaternion(p.getWorldQuaternion(qtmp));
    bone.parent.getWorldQuaternion(qinv); qinv.invert();
    const axis=axisWorld.applyQuaternion(qinv).normalize();
    qd.setFromAxisAngle(axis,angle);
    bone.quaternion.premultiply(qd);
  };
  const sag=(a,b)=>{const d=b.clone().sub(a);return Math.atan2(d.z,-d.y);}; // 0 = straight down, + = forward
  const applyArms=()=>{
    if(S.slide>0) return;                     // slide pose untouched
    if(p) p.updateMatrixWorld(true);
    const shL=loc(B.LeftArm), elL=loc(B.LeftForeArm), haL=loc(B.LeftHand);
    const shR=loc(B.RightArm), elR=loc(B.RightForeArm), haR=loc(B.RightHand);
    const hipL=loc(B.LeftUpLeg), knL=loc(B.LeftLeg||B.LeftKnee), hipR=loc(B.RightUpLeg), knR=loc(B.RightLeg||B.RightKnee);
    const thL=sag(hipL,knL), thR=sag(hipR,knR);           // leg swing
    const sides=[
      {arm:B.LeftArm, fore:B.LeftForeArm, sh:shL, el:elL, ha:haL, legAngle:thR, addSign:-1},
      {arm:B.RightArm, fore:B.RightForeArm, sh:shR, el:elR, ha:haR, legAngle:thL, addSign:+1}
    ];
    for(const s of sides){
      const tClip=sag(s.sh,s.el);
      const fNow=sag(s.el,s.ha);
      const flex=tClip-fNow;
      // 1. adduct: bring the elbow in toward the ribs
      rotBone(s.arm, Z, s.addSign*PARAMS.adduct);
      if(p) p.updateMatrixWorld(true);
      // 2. swing: set the upper arm's sagittal angle from the opposite leg, counter-phase
      const el2=loc(s.fore), sh2=loc(s.arm);
      const tNow=sag(sh2,el2);
      const tTarget=PARAMS.ratio*s.legAngle + PARAMS.bias;
      rotBone(s.arm, X, -(tTarget-tNow));
      if(p) p.updateMatrixWorld(true);
      // 3. elbow: keep the fold, open it a little
      const ha2=loc(s.ha), el3=loc(s.fore), sh3=loc(s.arm);
      const tArm=sag(sh3,el3), fNow2=sag(el3,ha2);
      const flexNow=tArm-fNow2;
      const fTarget=tArm-PARAMS.elbow*flexNow;
      rotBone(s.fore, X, -(fTarget-fNow2));
      if(p) p.updateMatrixWorld(true);
    }
  };
  const m=window.__runMode.mixer, orig=m.update.bind(m);
  m.update=(dt)=>{ orig(dt); try{applyArms();}catch(e){window.__armErr=String(e);} };
  const R=window.__dbg.renderer, comp=window.__dbg.composer, c=R.domElement;
  R.setPixelRatio(1); R.setSize(412,915,false); comp.setSize(412,915);
  comp.passes[0].camera.aspect=412/915; comp.passes[0].camera.updateProjectionMatrix();
  const shots=[], rows=[];
  for(let k=0;k<8;k++){
    step(6);
    window.__silhouetteMask(); comp.render();
    const hl=loc(B.LeftHand), hr=loc(B.RightHand), el=loc(B.LeftForeArm), er=loc(B.RightForeArm), sh=loc(B.LeftArm);
    rows.push({handL:[+hl.y.toFixed(2),+hl.z.toFixed(2)], handR:[+hr.y.toFixed(2),+hr.z.toFixed(2)], elbowOutL:+(el.x-sh.x).toFixed(2), elbowOutR:+(er.x-loc(B.RightArm).x).toFixed(2)});
    shots.push(c.toDataURL('image/jpeg',0.95));
  }
  return {rows, shots, err:window.__armErr||null, hip:+(loc(B.Hips).y).toFixed(2), bones:Object.keys(B)};
}, {adduct:0.45, ratio:0.8, bias:0.0, elbow:0.75});
res.shots.forEach((d,i)=>fs.writeFileSync('/downloads/shots/p1-'+i+'.jpg',Buffer.from(d.split(',')[1],'base64')));
console.log(JSON.stringify(res.rows));
console.log('err='+res.err,'hipY='+res.hip);console.log('bones='+res.bones.join(','));
b.disconnect();process.exit(0);
