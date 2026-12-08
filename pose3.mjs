/* Slide-pose sweep on the LIVE page, measured properly (matrixWorld refreshed before each read).
   Applies charLean pitch/drop plus thigh/knee overrides AFTER the game's update, renders, reports the
   world directions of face, back and toes so the picture and the numbers can be checked against each other. */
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
  const pos=o=>({x:o.matrixWorld.elements[12],y:o.matrixWorld.elements[13],z:o.matrixWorld.elements[14]});
  const norm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];};
  const out=[];let lowest=()=>{let m=1e9;av.traverse(o=>{if(o.isBone){const y=o.matrixWorld.elements[13];if(y<m)m=y;}});return +m.toFixed(2);};
  for(const v of V){
    let snaps=[];
    for(let k=0;k<4;k++){
      S.paused=false; S.invul=1e9; S.slide=1.0; g.upd(1/12); S.paused=true;
      cl.rotation.x=v.pitch; cl.rotation.y=v.yaw||0; cl.rotation.z=v.roll||0; cl.position.y=v.drop;
      const L=bn('LeftUpLeg'),R=bn('RightUpLeg'),LK=bn('LeftLeg'),RK=bn('RightLeg'),SP=bn('Spine2'),NK=bn('Neck');
      if(v.thigh!==undefined){ L.rotation.x=v.thigh; R.rotation.x=(v.thighR!==undefined?v.thighR:v.thigh);
        LK.rotation.x=v.knee||0; RK.rotation.x=(v.kneeR!==undefined?v.kneeR:(v.knee||0)); }
      if(v.spine!==undefined&&SP) SP.rotation.x=v.spine;
      if(v.neck!==undefined&&NK) NK.rotation.x=v.neck;
      av.updateMatrixWorld(true);
      window.__silhouetteMask(); window.__composer.render();
      if(k===3) snaps.push(c.toDataURL('image/jpeg',0.9).split(',')[1]);
    }
    av.updateMatrixWorld(true);
    const h=pos(bn('Hips')),hd=pos(bn('Head')),hf=pos(B['headfront']),fl=pos(bn('LeftFoot')),tl=pos(bn('LeftToeBase'));
    const camP=cam.position;
    const toCam=norm([camP.x-h.x,camP.y-h.y,camP.z-h.z]);
    const face=norm([hd.x-hf.x,hd.y-hf.y,hd.z-hf.z]);   /* headfront sits on the face side; verified against the standing pose */
    const back=face.map(v=>-v);
    const toes=norm([tl.x-fl.x,tl.y-fl.y,tl.z-fl.z]);
    const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    out.push({id:v.id,img:snaps[0],hipsY:+h.y.toFixed(2),headY:+hd.y.toFixed(2),footY:+fl.y.toFixed(2),
      faceY:+face[1].toFixed(2),faceToCam:+dot(face,toCam).toFixed(2),backToCam:+dot(back,toCam).toFixed(2),
      toesToCam:+dot(toes,toCam).toFixed(2),toesY:+toes[1].toFixed(2),headMinusHipsY:+(hd.y-h.y).toFixed(2),feetZrel:+(fl.z-h.z).toFixed(2),headZrel:+(hd.z-h.z).toFixed(2),lowY:lowest()});
  }
  return out;
},V);
res.forEach(r=>fs.writeFileSync(`${OUT}/v${String(r.id).padStart(2,'0')}.jpg`,Buffer.from(r.img,'base64')));
console.log(JSON.stringify(res.map(({img,...r})=>r)));
b.disconnect();
