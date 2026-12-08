/* Slide pose built in WORLD directions instead of guessed local angles: aim the thigh and shin bones at
   directions on the road, then read back what the frame actually shows. */
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const OUT=process.env.OUT||'/tmp/posegrid'; fs.rmSync(OUT,{recursive:true,force:true}); fs.mkdirSync(OUT,{recursive:true});
const W=Number(process.env.W||206), H=Number(process.env.H||457);
const V=JSON.parse(fs.readFileSync(process.env.VFILE,'utf8'));
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:600000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.evaluate((W,H)=>{
  const S=window.__g.S; window.__startLevel(1); S.paused=true; S.invul=1e9;
  window.__outlineOn=true; window.__dbg.bloomPass.enabled=true;
  window.__dbg.renderer.setPixelRatio(1); window.__dbg.renderer.setSize(W,H,false);
  window.__dbg.composer.setSize(W,H);
  window.__dbg.composer.passes[0].camera.aspect=412/915;
  window.__dbg.composer.passes[0].camera.updateProjectionMatrix();
},W,H);
const res=await pg.evaluate((V)=>{
  const S=window.__g.S,g=window.__g,av=window.__rider.avatar,cl=window.__rider.charLean,c=window.__dbg.renderer.domElement,cam=window.__dbg.composer.passes[0].camera;
  const B={}; av.traverse(o=>{ if(o.isBone) B[o.name]=o; });
  const bn=n=>B['mixamorig'+n];
  const V3=bn('Hips').position.constructor, Q=bn('Hips').quaternion.constructor;
  const wpos=o=>o.matrixWorld.elements;
  const p3=o=>{const e=wpos(o);return [e[12],e[13],e[14]];};
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  /* aim a bone so its long axis points along a world direction */
  const aim=(bone,dir,sign)=>{ const qp=bone.parent.getWorldQuaternion(new Q());
    const d=new V3(dir[0],dir[1],dir[2]).normalize().applyQuaternion(qp.clone().invert());
    const axis=new V3(0,sign,0);
    bone.quaternion.setFromUnitVectors(axis,d); };
  const detectSign=(bone,child)=>{ const e=bone.matrixWorld.elements; const y=[e[4],e[5],e[6]];
    const seg=norm(sub(p3(child),p3(bone))); return dot(norm(y),seg)>=0?1:-1; };
  const out=[];
  for(const v of V){
    let snaps=[];
    for(let k=0;k<4;k++){
      S.paused=false; S.invul=1e9; S.slide=1.0; g.upd(1/12); S.paused=true;
      cl.rotation.x=v.pitch; cl.rotation.y=v.yaw||0; cl.rotation.z=v.roll||0; cl.position.y=v.drop||0;
      av.updateMatrixWorld(true);
      if(v.hipTarget!==undefined){ for(let it=0;it<3;it++){ const hy=bn('Hips').matrixWorld.elements[13]; cl.position.y+=(v.hipTarget-hy); av.updateMatrixWorld(true); } }
      const L=bn('LeftUpLeg'),R=bn('RightUpLeg'),LK=bn('LeftLeg'),RK=bn('RightLeg');
      const sL=detectSign(L,bn('LeftLeg')), sR=detectSign(R,bn('RightLeg'));
      const th=(v.thighDeg||0)*Math.PI/180, sh=(v.shinDeg||0)*Math.PI/180;  /* degrees below horizontal */
      const sp=v.splay||0;
      const tdL=norm([-sp,-Math.sin(th),-Math.cos(th)]), tdR=norm([sp,-Math.sin(th),-Math.cos(th)]);
      const sd=[0,-Math.sin(sh),-Math.cos(sh)];
      aim(L,tdL,sL); aim(R,tdR,sR);
      av.updateMatrixWorld(true);
      const sL2=detectSign(LK,bn('LeftFoot')), sR2=detectSign(RK,bn('RightFoot'));
      aim(LK,sd,sL2); aim(RK,sd,sR2);
      if(v.neck!==undefined&&bn('Neck')) bn('Neck').rotation.x=v.neck;
      if(v.spine!==undefined&&bn('Spine2')) bn('Spine2').rotation.x=v.spine;
      av.updateMatrixWorld(true);
      window.__silhouetteMask(); window.__composer.render();
      if(k===3) snaps.push(c.toDataURL('image/jpeg',0.9).split(',')[1]);
    }
    av.updateMatrixWorld(true);
    const h=p3(bn('Hips')),hd=p3(bn('Head')),hf=p3(B['headfront']),fl=p3(bn('LeftFoot')),fr=p3(bn('RightFoot')),tl=p3(bn('LeftToeBase'));
    const camP=[cam.position.x,cam.position.y,cam.position.z];
    const toCam=norm(sub(camP,h));
    const face=norm(sub(hd,hf)), back=face.map(x=>-x), toes=norm(sub(tl,fl));
    let lo=1e9; av.traverse(o=>{ if(o.isBone){ const y=o.matrixWorld.elements[13]; if(y<lo)lo=y; } });
    out.push({id:v.id,img:snaps[0],hipsY:+h[1].toFixed(2),headY:+hd[1].toFixed(2),footY:+fl[1].toFixed(2),footZrel:+(fl[2]-h[2]).toFixed(2),
      faceY:+face[1].toFixed(2),backToCam:+dot(back,toCam).toFixed(2),toesToCam:+dot(toes,toCam).toFixed(2),toesY:+toes[1].toFixed(2),lowY:+lo.toFixed(2),
      spanZ:+(fl[2]-hd[2]).toFixed(2)});
  }
  return out;
},V);
res.forEach(r=>fs.writeFileSync(`${OUT}/v${String(r.id).padStart(2,'0')}.jpg`,Buffer.from(r.img,'base64')));
console.log(JSON.stringify(res.map(({img,...r})=>r)));
b.disconnect();
