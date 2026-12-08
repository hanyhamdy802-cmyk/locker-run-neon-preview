import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:600000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
const r=await pg.evaluate(()=>{
  const S=window.__g.S,g=window.__g,av=window.__rider.avatar,cl=window.__rider.charLean,c=window.__dbg.renderer.domElement;
  const comp=window.__dbg.composer, cam=comp.passes[0].camera;
  window.__startLevel(1); S.paused=true; S.invul=1e9;
  window.__dbg.renderer.setPixelRatio(1); window.__dbg.renderer.setSize(240,530,false); comp.setSize(240,530);
  cam.aspect=240/530; cam.updateProjectionMatrix();
  const B={}; av.traverse(o=>{ if(o.isBone) B[o.name]=o; });
  const bn=n=>B['mixamorig'+n];
  const V3=bn('Hips').position.constructor, Q=bn('Hips').quaternion.constructor;
  const p3=o=>{const e=o.matrixWorld.elements;return [e[12],e[13],e[14]];};
  const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
  const aim=(bone,dir,sign)=>{ const qp=bone.parent.getWorldQuaternion(new Q());
    const d=new V3(dir[0],dir[1],dir[2]).normalize().applyQuaternion(qp.clone().invert());
    bone.quaternion.setFromUnitVectors(new V3(0,sign,0),d); };
  const detectSign=(bone,child)=>{ const e=bone.matrixWorld.elements; const y=norm([e[4],e[5],e[6]]);
    const seg=norm([p3(child)[0]-p3(bone)[0],p3(child)[1]-p3(bone)[1],p3(child)[2]-p3(bone)[2]]);
    return (y[0]*seg[0]+y[1]*seg[1]+y[2]*seg[2])>=0?1:-1; };
  const poseIt=(v)=>{ cl.rotation.x=v.pitch; cl.position.y=0; av.updateMatrixWorld(true);
    for(let it=0;it<3;it++){ const hy=bn('Hips').matrixWorld.elements[13]; cl.position.y+=(v.hipTarget-hy); av.updateMatrixWorld(true); }
    const th=v.thighDeg*Math.PI/180, sh=v.shinDeg*Math.PI/180, sp=v.splay;
    const L=bn('LeftUpLeg'),R=bn('RightUpLeg'),LK=bn('LeftLeg'),RK=bn('RightLeg');
    const sL=detectSign(L,bn('LeftLeg')),sR=detectSign(R,bn('RightLeg'));
    aim(L,norm([-sp,-Math.sin(th),-Math.cos(th)]),sL); aim(R,norm([sp,-Math.sin(th),-Math.cos(th)]),sR);
    av.updateMatrixWorld(true);
    const s2=detectSign(LK,bn('LeftFoot')),s3=detectSign(RK,bn('RightFoot'));
    aim(LK,[0,-Math.sin(sh),-Math.cos(sh)],s2); aim(RK,[0,-Math.sin(sh),-Math.cos(sh)],s3);
    if(bn('Neck')) bn('Neck').rotation.x=v.neck;
    av.updateMatrixWorld(true); };
  const shoot=(v,side)=>{
    S.paused=false; S.invul=1e9; S.slide=1.0; g.upd(1/12); S.paused=true;
    poseIt(v);
    const hips=p3(bn('Hips'));
    if(side){ cam.position.set(hips[0]+3.6, hips[1]+1.2, hips[2]+0.6); cam.lookAt(hips[0],hips[1]+0.1,hips[2]); }
    else { /* let the game place it */ }
    window.__silhouetteMask(); comp.render();
    return c.toDataURL('image/jpeg',0.9).split(',')[1];
  };
  const V={pitch:0.6,hipTarget:0.4,neck:0.45,splay:0.3,thighDeg:8,shinDeg:4};
  const play=shoot(V,false);
  /* play camera is restored by the game next update; take the side shot from a fresh update */
  S.paused=false; S.invul=1e9; S.slide=1.0; g.upd(1/12); S.paused=true; poseIt(V);
  const hips=p3(bn('Hips'));
  cam.position.set(hips[0]+3.6,hips[1]+1.2,hips[2]+0.6); cam.lookAt(hips[0],hips[1]+0.1,hips[2]);
  window.__silhouetteMask(); comp.render();
  const side=c.toDataURL('image/jpeg',0.9).split(',')[1];
  return {play,side};
});
fs.writeFileSync('/tmp/side-play.jpg',Buffer.from(r.play,'base64'));
fs.writeFileSync('/tmp/side-side.jpg',Buffer.from(r.side,'base64'));
console.log('ok'); b.disconnect();
