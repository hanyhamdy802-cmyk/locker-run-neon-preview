import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.reload({waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{if(window.__dbg){window.__dbg.renderer.setSize(8,8);window.__dbg.composer.setSize(8,8);}});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:120000,polling:500});
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,T=window.__THREE;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<300;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  const cam=comp.passes[0].camera; cam.aspect=412/915; cam.updateProjectionMatrix();
  window.__dbg.renderer.setPixelRatio(1);window.__dbg.renderer.setSize(412,915,false);comp.setSize(412,915);
  const rc=new T.Raycaster(); const hits=[];
  for(const [px,py] of [[206,660],[206,700],[206,760],[120,700],[300,700],[206,600],[206,830]]){
    const ndc=new T.Vector2((px/412)*2-1, -(py/915)*2+1);
    rc.setFromCamera(ndc,cam);
    const objs=[]; g.scene.traverse(o=>{ if(o.isMesh||o.isPoints||o.isSprite||o.isInstancedMesh) objs.push(o); });
    const hs=rc.intersectObjects(objs,false).slice(0,4).map(h=>{
      let chain=[],o=h.object; while(o&&o!==g.scene){ chain.push(o.name||o.type); o=o.parent; }
      const m=h.object.material; return {d:+h.distance.toFixed(1), chain:chain.join('<'), mat:m&&m.type, col:m&&m.color?m.color.getHexString():'', op:m&&m.opacity, map:!!(m&&m.map)};
    });
    hits.push({px,py,hs});
  }
  window.__silhouetteMask();comp.render();
  const masked=c.toDataURL('image/jpeg',0.92);
  comp.render();
  const plain=c.toDataURL('image/jpeg',0.92);
  return {hits, masked, plain};
});
console.log(JSON.stringify(out.hits));
fs.writeFileSync('/downloads/shots/oval-masked.jpg',Buffer.from(out.masked.split(',')[1],'base64'));
fs.writeFileSync('/downloads/shots/oval-plain.jpg',Buffer.from(out.plain.split(',')[1],'base64'));
b.disconnect();process.exit(0);
