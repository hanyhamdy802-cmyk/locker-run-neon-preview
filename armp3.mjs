import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:250000});
const pg=await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
await new Promise(r=>setTimeout(r,2500));
const VARIANTS=[
 {name:'D', adduct:0.15, ratio:1.50, bias:0.30, elbow:1.30, open:0.25},
 {name:'E', adduct:0.05, ratio:1.60, bias:0.35, elbow:1.35, open:0.35},
 {name:'F', adduct:0.20, ratio:1.30, bias:0.45, elbow:1.25, open:0.15}
];
const res=await pg.evaluate((VARIANTS)=>{
  const g=window.__g,S=g.S;
  S.paused=true;
  const step=(n)=>{for(let i=0;i<n;i++){S.paused=false;g.upd(1/60);S.paused=true;}};
  let guard=0; while(guard++<800&&S.s<60) step(4);
  const p=g.playerRef&&g.playerRef();
  const B={}; (p||window.__dbg.scene).traverse(o=>{if(o.isBone)B[o.name.replace(/^mixamorig/,'')]=o;});
  const V=p.position.constructor;
  const vc=new V();
  const QC=B.LeftArm.quaternion.constructor;
  const X=new V(1,0,0), Z=new V(0,0,1);
  const qtmp=new QC(), qinv=new QC(), qd=new QC();
  const loc=(bone)=>{ if(!bone||!bone.getWorldPosition) return null; bone.getWorldPosition(vc); const t=vc.clone(); p.worldToLocal(t); return t; };
  const rotBone=(bone,axisLocal,angle)=>{
    if(!angle||!bone) return;
    const axisWorld=axisLocal.clone().applyQuaternion(p.getWorldQuaternion(qtmp));
    bone.parent.getWorldQuaternion(qinv); qinv.invert();
    const axis=axisWorld.applyQuaternion(qinv).normalize();
    qd.setFromAxisAngle(axis,angle);
    bone.quaternion.premultiply(qd);
  };
  const sag=(a,b)=>{ if(!a||!b) return 0; const d=b.clone().sub(a); return Math.atan2(d.z,-d.y); };
  let P=VARIANTS[0];
  const applyArms=()=>{
    if(S.slide>0) return;
    if(!B.LeftArm||!B.LeftArm.getWorldPosition) return;
    if(p) p.updateMatrixWorld(true);
    const shL=loc(B.LeftArm), elL=loc(B.LeftForeArm), haL=loc(B.LeftHand);
    const shR=loc(B.RightArm), elR=loc(B.RightForeArm), haR=loc(B.RightHand);
    const hipL=loc(B.LeftUpLeg), knL=loc(B.LeftLeg), hipR=loc(B.RightUpLeg), knR=loc(B.RightLeg);
    if(!shL||!elL||!haL||!shR||!elR||!haR||!hipL||!knL||!hipR||!knR) return;
    const thL=sag(hipL,knL), thR=sag(hipR,knR);
    const sides=[
      {arm:B.LeftArm, fore:B.LeftForeArm, hand:B.LeftHand, sh:shL, el:elL, ha:haL, legAngle:thR, addSign:-1},
      {arm:B.RightArm, fore:B.RightForeArm, hand:B.RightHand, sh:shR, el:elR, ha:haR, legAngle:thL, addSign:+1}
    ];
    for(const s of sides){
      try{
        const behind=Math.max(0,-(P.ratio*s.legAngle+P.bias));
        rotBone(s.arm, Z, s.addSign*(P.adduct - (P.open||0)*behind));
        if(p) p.updateMatrixWorld(true);
        const sh2=loc(s.arm), el2=loc(s.fore);
        const tNow=sag(sh2,el2);
        rotBone(s.arm, X, -(P.ratio*s.legAngle + P.bias - tNow));
        if(p) p.updateMatrixWorld(true);
        const sh3=loc(s.arm), el3=loc(s.fore), ha3=loc(s.hand);
        const tArm=sag(sh3,el3), fNow=sag(el3,ha3);
        rotBone(s.fore, X, -( (tArm - P.elbow*(tArm-fNow)) - fNow ));
        if(p) p.updateMatrixWorld(true);
      }catch(e){ window.__armErr=String(e); }
    }
  };
  const m=window.__runMode.mixer, orig=m.update.bind(m);
  m.update=(dt)=>{ orig(dt); try{applyArms();}catch(e){window.__armErr=String(e);} };
  const R=window.__dbg.renderer, comp=window.__dbg.composer, c=R.domElement;
  R.setPixelRatio(1); R.setSize(412,915,false); comp.setSize(412,915);
  comp.passes[0].camera.aspect=412/915; comp.passes[0].camera.updateProjectionMatrix();
  const out=[];
  for(const vv of VARIANTS){
    P=vv;
    const frames=[];
    for(let k=0;k<6;k++){
      step(5);
      window.__silhouetteMask(); comp.render();
      const hl=loc(B.LeftHand), hr=loc(B.RightHand), el=loc(B.LeftForeArm), er=loc(B.RightForeArm), shl=loc(B.LeftArm), shr=loc(B.RightArm);
      frames.push({shot:c.toDataURL('image/jpeg',0.95), L:[+hl.y.toFixed(2),+hl.z.toFixed(2),+hl.x.toFixed(2)], R:[+hr.y.toFixed(2),+hr.z.toFixed(2),+hr.x.toFixed(2)], outL:+(el.x-shl.x).toFixed(2), outR:+(er.x-shr.x).toFixed(2)});
    }
    // front = highest hand, back = lowest hand
    const byY=[...frames].sort((a,b)=>b.L[0]-a.L[0]);
    out.push({name:vv.name, hi:byY[0], lo:byY[byY.length-1], all:frames.map(f=>({L:f.L,R:f.R,outL:f.outL,outR:f.outR}))});
    out[out.length-1].hiShot=byY[0].shot; out[out.length-1].loShot=byY[byY.length-1].shot;
    delete out[out.length-1].hi.shot; delete out[out.length-1].lo.shot;
    frames.forEach(f=>delete f.shot);
  }
  return {out, err:window.__armErr||null, hip:+(loc(B.Hips).y).toFixed(2), chest:+(loc(B.Spine2).y).toFixed(2)};
}, VARIANTS);
res.out.forEach(v=>{
  fs.writeFileSync('/downloads/shots/v'+v.name+'-hi.jpg',Buffer.from(v.hiShot.split(',')[1],'base64'));
  fs.writeFileSync('/downloads/shots/v'+v.name+'-lo.jpg',Buffer.from(v.loShot.split(',')[1],'base64'));
  delete v.hiShot; delete v.loShot;
});
console.log(JSON.stringify(res,null,1));
b.disconnect();process.exit(0);
