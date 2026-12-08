/* Which way is he actually facing in the slide? Derived from the rig's world basis, not from the sign of any angle:
   at standing we know the truth (he runs away from the camera, soles on the road), so we record the face axis and the
   sole axis in each bone's own frame, then re-read those same local axes in the slide pose. */
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:600000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
const r=await pg.evaluate(()=>{
  const S=window.__g.S,g=window.__g,cam=window.__dbg.composer.passes[0].camera;
  const av=window.__rider.avatar; const B={}; av.traverse(o=>{if(o.isBone)B[o.name]=o;});
  const bn=n=>B['mixamorig'+n];
  const pos=o=>{const e=o.matrixWorld.elements;return {x:e[12],y:e[13],z:e[14]};};
  const basis=o=>{const e=o.matrixWorld.elements;
    const n=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];};
    return {X:n([e[0],e[1],e[2]]),Y:n([e[4],e[5],e[6]]),Z:n([e[8],e[9],e[10]])};};
  const toLocal=(bs,v)=>[v[0]*bs.X[0]+v[1]*bs.X[1]+v[2]*bs.X[2], v[0]*bs.Y[0]+v[1]*bs.Y[1]+v[2]*bs.Y[2], v[0]*bs.Z[0]+v[1]*bs.Z[1]+v[2]*bs.Z[2]];
  const toWorld=(bs,l)=>[0,1,2].map(i=>bs.X[i]*l[0]+bs.Y[i]*l[1]+bs.Z[i]*l[2]);
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const norm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];};
  const step=(n,hold)=>{for(let i=0;i<n;i++){S.paused=false;S.invul=1e9;if(hold)S.slide=hold;g.upd(1/12);S.paused=true;}};
  window.__startLevel(1); S.paused=true;
  window.__dbg.renderer.setPixelRatio(1); window.__dbg.renderer.setSize(412,915,false);
  window.__dbg.composer.setSize(412,915);
  window.__dbg.composer.passes[0].camera.aspect=412/915; window.__dbg.composer.passes[0].camera.updateProjectionMatrix();

  /* --- standing: ground truth --- */
  step(8);
  const camPos={x:cam.position.x,y:cam.position.y,z:cam.position.z};
  const hdS=pos(bn('Head')), hfStand=pos(B['headfront']);
  const faceStand=norm([hfStand.x-hdS.x,hfStand.y-hdS.y,hfStand.z-hdS.z]);
  const hipsS=pos(bn('Hips')), headS=pos(bn('Head')), headTopS=pos(bn('HeadTop_End'));
  const FWD=norm([hipsS.x-camPos.x,0,hipsS.z-camPos.z]);            /* he runs away from the camera */
  const DOWN=[0,-1,0];
  const hfS=pos(bn('HeadTop_End')), hfF=pos(B['headfront']);
  const headBs=basis(bn('Head')), footBs=basis(bn('LeftFoot')), footBsR=basis(bn('RightFoot')), spBs=basis(bn('Spine2'));
  const faceLocal=toLocal(headBs,FWD), soleLocalL=toLocal(footBs,DOWN), soleLocalR=toLocal(footBsR,DOWN), chestUpLocal=toLocal(spBs,[0,1,0]);

  /* --- slide, current published tune --- */
  window.__slideTune={pitch:-1.62,drop:-.22,clipT:.34};
  step(18,1.0); console.log('slideState',S.slide.toFixed(2),window.__slidePose&&window.__slidePose.pitch);
  const hips=pos(bn('Hips')), head=pos(bn('Head')), headTop=pos(bn('HeadTop_End'));
  const fl=pos(bn('LeftFoot')), fr=pos(bn('RightFoot'));
  const faceW=toWorld(basis(bn('Head')),faceLocal);
  const hf=pos(B['headfront']), hd=pos(bn('Head'));
  const faceGeo=norm([hf.x-hd.x,hf.y-hd.y,hf.z-hd.z]);
  const soleWL=toWorld(basis(bn('LeftFoot')),soleLocalL), soleWR=toWorld(basis(bn('RightFoot')),soleLocalR);
  const chestW=toWorld(basis(bn('Spine2')),chestUpLocal);
  const toCam=norm([camPos.x-hips.x,camPos.y-hips.y,camPos.z-hips.z]);
  window.__silhouetteMask(); window.__composer.render();
  const img=c=window.__dbg.renderer.domElement.toDataURL('image/jpeg',0.9).split(',')[1];
  return {img, pose:window.__slidePose, camPos,
    faceStanding:faceStand.map(v=>+v.toFixed(2)), FWDstand:FWD.map(v=>+v.toFixed(2)),
    standing:{hipsY:+hipsS.y.toFixed(2), headY:+headS.y.toFixed(2), headTopY:+headTopS.y.toFixed(2), FWD:FWD.map(v=>+v.toFixed(2))},
    slide:{hipsY:+hips.y.toFixed(2), headY:+head.y.toFixed(2), headTopY:+headTop.y.toFixed(2), footLY:+fl.y.toFixed(2), footRY:+fr.y.toFixed(2),
      faceGeoY:+faceGeo[1].toFixed(3), faceGeoVec:faceGeo.map(v=>+v.toFixed(2)), faceGeoToCamDot:+dot(faceGeo,toCam).toFixed(2), faceY:+faceW[1].toFixed(3), faceVec:faceW.map(v=>+v.toFixed(2)),
      soleLY:+soleWL[1].toFixed(3), soleRY:+soleWR[1].toFixed(3), soleLVec:soleWL.map(v=>+v.toFixed(2)),
      soleToCamDot:+dot(norm(soleWL),toCam).toFixed(2), faceToCamDot:+dot(faceW,toCam).toFixed(2),
      chestUpY:+chestW[1].toFixed(3), chestToCamDot:+dot(norm(chestW),toCam).toFixed(2)},
    localAxes:{faceLocal:faceLocal.map(v=>+v.toFixed(2)), soleLocalL:soleLocalL.map(v=>+v.toFixed(2))}};
});
fs.writeFileSync('/downloads/shots/slide-facecheck.jpg',Buffer.from(r.img,'base64'));
delete r.img; console.log(JSON.stringify(r,null,1)); b.disconnect();
