import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
const errs=[]; pg.on('pageerror',e=>errs.push(String(e.message).slice(0,120)));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:45000});
console.log('scripts', await pg.evaluate(()=>[...document.scripts].map(s=>s.src.split('/').pop()).join(',')));
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
await new Promise(r=>setTimeout(r,3000));
const run=await pg.evaluate(()=>({s:Math.round(window.__g.S.s)}));
console.log('running, s after 3s =', run.s, '| pageerrors', errs.length, errs.slice(0,2));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true; let guard=0, best=null;
  while(guard++<6000){ S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;
    if(S.s>150){ const near=g.__ents?null:null; }
    const cand=(window.__dbg&&window.__g)?null:null;
    if(S.s>150){ let b2=null,bd=1e9; for(const e of g.ents||[]){ if(e.type!=='block'&&e.type!=='mover')continue; const ds=e.s-S.s; if(ds<20||ds>45)continue; if(ds<bd){bd=ds;b2=e;} } if(b2){best=b2;break;} }
  }
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  window.__silhouetteMask();comp.render();
  let vis=0; g.scene.traverse(o=>{ if(o.isMesh&&o.visible&&o.geometry&&o.geometry.type==='PlaneGeometry'&&o.geometry.parameters&&Math.abs(o.geometry.parameters.width-1.5)<.01) vis++; });
  return {img:c.toDataURL('image/jpeg',0.92), s:Math.round(S.s), vis, best: best?{type:best.type,lane:best.lane,s:Math.round(best.s)}:null};
});
fs.writeFileSync('/downloads/shots/arrows-L1.jpg',Buffer.from(out.img.split(',')[1],'base64'));
console.log('s=', out.s, 'arrows visible', out.vis, 'nearest', JSON.stringify(out.best));
b.disconnect();process.exit(0);
