import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.reload({waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{if(window.__dbg){window.__dbg.renderer.setSize(8,8);window.__dbg.composer.setSize(8,8);}});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:120000,polling:500});
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer,T=window.__THREE;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<300;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  const cv=document.createElement('canvas'); cv.width=412; cv.height=915; const cx=cv.getContext('2d',{willReadFrequently:true});
  const map=()=>{ cx.drawImage(c,0,0); const d=cx.getImageData(0,0,412,915).data; const rows=[];
    for(let y=0;y<915;y+=61){ let line=''; for(let x=0;x<412;x+=26){ let s=0,n=0; for(let yy=y;yy<Math.min(915,y+61);yy+=4) for(let xx=x;xx<Math.min(412,x+26);xx+=4){ const i=(yy*412+xx)*4; s+=(d[i]+d[i+1]+d[i+2])/3; n++; } line+=String(Math.min(9,Math.round(s/n/6))); } rows.push(line); }
    return rows; };
  comp.render(); const m1=map();
  // hide only the player subtree
  const pl=g.player; const pv=pl.visible; pl.visible=false; comp.render(); const m2=map(); pl.visible=pv;
  // raycast at the darkest mid-frame block
  const rc=new T.Raycaster(); const hits=[];
  for(const [px,py] of [[206,700],[206,660],[160,720],[250,720],[206,760]]){
    rc.setFromCamera(new T.Vector2((px/412)*2-1,-(py/915)*2+1), comp.passes[0].camera);
    const objs=[]; g.scene.traverse(o=>{ if(o.isMesh||o.isInstancedMesh) objs.push(o); });
    hits.push({px,py,h:rc.intersectObjects(objs,false).slice(0,3).map(x=>{let ch=[],o=x.object;while(o&&o!==g.scene){ch.push(o.name||o.type);o=o.parent;} const m=x.object.material; return {d:+x.distance.toFixed(1),chain:ch.join('<'),mat:m&&m.type,col:m&&m.color?m.color.getHexString():'',op:m&&m.opacity,blend:m&&m.blending,map:m&&m.map?'y':'n'};})});
  }
  return {m1,m2,hits};
});
console.log('WITH player:'); out.m1.forEach((r,i)=>console.log(String(i*61).padStart(3),r));
console.log('PLAYER HIDDEN:'); out.m2.forEach((r,i)=>console.log(String(i*61).padStart(3),r));
console.log(JSON.stringify(out.hits));
b.disconnect();process.exit(0);
