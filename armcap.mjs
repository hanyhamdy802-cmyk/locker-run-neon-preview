import puppeteer from 'puppeteer-core';
import fs from 'fs';
const URL='https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html?cb='+Date.now();
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:250000});
const pg=await b.newPage();
const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
await pg.setCacheEnabled(false);
await pg.goto(URL,{waitUntil:'load',timeout:60000});
const build=await pg.evaluate(()=>[...document.scripts].map(s=>s.src).filter(s=>/main-/.test(s)).join(','));
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
await new Promise(r=>setTimeout(r,2500));
const res=await pg.evaluate(()=>{
  const g=window.__g,S=g.S;
  S.paused=true;
  const step=(n)=>{for(let i=0;i<n;i++){S.paused=false;g.upd(1/60);S.paused=true;}};
  let guard=0; while(guard++<800&&S.s<60) step(4);
  const p=g.playerRef&&g.playerRef();
  const B={}; (p||window.__dbg.scene).traverse(o=>{if(o.isBone)B[o.name.replace(/^mixamorig/,'')]=o;});
  const V=p.position.constructor, v=new V();
  const loc=(bone)=>{bone.getWorldPosition(v);const t=v.clone();p.worldToLocal(t);return t;};
  const R=window.__dbg.renderer, comp=window.__dbg.composer, c=R.domElement;
  R.setPixelRatio(1); R.setSize(412,915,false); comp.setSize(412,915);
  comp.passes[0].camera.aspect=412/915; comp.passes[0].camera.updateProjectionMatrix();
  const frames=[];
  for(let k=0;k<8;k++){
    step(6);
    window.__silhouetteMask(); comp.render();
    const hl=loc(B.LeftHand), hr=loc(B.RightHand), el=loc(B.LeftForeArm), er=loc(B.RightForeArm), shl=loc(B.LeftArm), shr=loc(B.RightArm);
    frames.push({shot:c.toDataURL('image/jpeg',0.95), L:[+hl.y.toFixed(2),+hl.z.toFixed(2)], R:[+hr.y.toFixed(2),+hr.z.toFixed(2)], outL:+(el.x-shl.x).toFixed(2), outR:+(er.x-shr.x).toFixed(2), spread:+Math.abs(hl.y-hr.y).toFixed(2)});
  }
  const sorted=[...frames].sort((a,b)=>b.spread-a.spread);
  // the two most opposed frames, and make sure they are opposite (L higher in one, R higher in the other)
  const first=sorted[0]; const second=sorted.find(f=>(f.L[0]-f.R[0])*(first.L[0]-first.R[0])<0)||sorted[1];
  // loop check: does the sim advance on its own with the page's own loop
  const s0=S.s; S.paused=false; const t0=Date.now();
  return {frames:frames.map(f=>({L:f.L,R:f.R,outL:f.outL,outR:f.outR,spread:f.spread})), a:first, bb:second, s0:+s0.toFixed(1), hip:+loc(B.Hips).y.toFixed(2), chest:+loc(B.Spine2).y.toFixed(2)};
});
fs.writeFileSync('/downloads/shots/a-hi.jpg',Buffer.from(res.a.shot.split(',')[1],'base64'));
fs.writeFileSync('/downloads/shots/a-lo.jpg',Buffer.from(res.bb.shot.split(',')[1],'base64'));
delete res.a.shot; delete res.bb.shot;
// let the page run on its own for 4 s to prove the loop advances without a probe stepping it
await new Promise(r=>setTimeout(r,4000));
const live=await pg.evaluate(()=>({s:+window.__g.S.s.toFixed(1),errs:0}));
console.log('bundle='+build);
console.log('A='+JSON.stringify(res.a));
console.log('B='+JSON.stringify(res.bb));
console.log('hip='+res.hip,'chest='+res.chest);
console.log('frames='+JSON.stringify(res.frames));
console.log('loop: s at probe='+res.s0+' after 4s alone='+live.s);
console.log('pageerrors='+JSON.stringify(errs));
b.disconnect();process.exit(0);
