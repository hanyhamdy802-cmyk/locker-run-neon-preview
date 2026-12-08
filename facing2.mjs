/* Truth about the published slide pose, with matrixWorld refreshed before every measurement. */
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:600000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
const r=await pg.evaluate(()=>{
  const S=window.__g.S,g=window.__g,av=window.__rider.avatar,cl=window.__rider.charLean,cam=window.__dbg.composer.passes[0].camera;
  const B={}; av.traverse(o=>{ if(o.isBone) B[o.name]=o; });
  const bn=n=>B['mixamorig'+n];
  const pos=o=>({x:o.matrixWorld.elements[12],y:o.matrixWorld.elements[13],z:o.matrixWorld.elements[14]});
  const norm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];};
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const step=(n,hold)=>{for(let i=0;i<n;i++){S.paused=false;S.invul=1e9;if(hold)S.slide=hold;g.upd(1/12);S.paused=true;} av.updateMatrixWorld(true);};
  window.__startLevel(1); S.paused=true;
  window.__dbg.renderer.setPixelRatio(1); window.__dbg.renderer.setSize(412,915,false);
  window.__dbg.composer.setSize(412,915);
  window.__dbg.composer.passes[0].camera.aspect=412/915; window.__dbg.composer.passes[0].camera.updateProjectionMatrix();
  step(8);
  const camP={x:cam.position.x,y:cam.position.y,z:cam.position.z};
  const hS=pos(bn('Hips')), hdS=pos(bn('Head')), hfS=pos(B['headfront']), ftS=pos(bn('LeftFoot'));
  const FWD=norm([hS.x-camP.x,0,hS.z-camP.z]);
  const faceStand=norm([hfS.x-hdS.x,hfS.y-hdS.y,hfS.z-hdS.z]);
  const soleStand=[0,-1,0];
  const stand={hipsY:+hS.y.toFixed(2),headY:+hdS.y.toFixed(2),headZ:+hdS.z.toFixed(2),footY:+ftS.y.toFixed(2),faceVec:faceStand.map(v=>+v.toFixed(2)),FWD:FWD.map(v=>+v.toFixed(2))};
  step(18,1.0);
  const h=pos(bn('Hips')), hd=pos(bn('Head')), hf=pos(B['headfront']), fl=pos(bn('LeftFoot')), fr=pos(bn('RightFoot')), tl=pos(bn('LeftToeBase'));
  const face=norm([hf.x-hd.x,hf.y-hd.y,hf.z-hd.z]);
  const footAxis=norm([tl.x-fl.x,tl.y-fl.y,tl.z-fl.z]);           /* foot points toes-ward */
  const toCam=norm([camP.x-h.x,camP.y-h.y,camP.z-h.z]);
  const bodyUp=norm([hd.x-h.x,hd.y-h.y,hd.z-h.z]);                 /* hips -> head */
  window.__silhouetteMask(); window.__composer.render();
  const img=window.__dbg.renderer.domElement.toDataURL('image/jpeg',0.9).split(',')[1];
  return {img, pose:window.__slidePose, stand,
    slide:{hipsY:+h.y.toFixed(2),headY:+hd.y.toFixed(2),headZ:+hd.z.toFixed(2),footLY:+fl.y.toFixed(2),footRY:+fr.y.toFixed(2),
      faceY:+face[1].toFixed(2), faceVec:face.map(v=>+v.toFixed(2)), faceToCamDot:+dot(face,toCam).toFixed(2),
      bodyUpY:+bodyUp[1].toFixed(2), bodyUpToCamDot:+dot(bodyUp,toCam).toFixed(2),
      footAxisY:+footAxis[1].toFixed(2), footAxisToCamDot:+dot(footAxis,toCam).toFixed(2),
      headMinusHipsZ:+(hd.z-h.z).toFixed(2), headMinusHipsY:+(hd.y-h.y).toFixed(2)}};
});
fs.writeFileSync('/downloads/shots/slide-facecheck.jpg',Buffer.from(r.img,'base64'));
delete r.img; console.log(JSON.stringify(r)); b.disconnect();
