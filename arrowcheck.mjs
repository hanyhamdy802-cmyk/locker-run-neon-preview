import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:45000});
console.log('scripts', await pg.evaluate(()=>[...document.scripts].map(s=>s.src.split('/').pop()).join(',')));
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true;
  const shots=[]; let guard=0;
  // run until an obstacle is 20-40 m ahead and s>150
  while (guard++ < 4000) {
    S.paused=false; S.invul=1e9; g.upd(1/60); S.paused=true;
    if (S.s > 150) { const near = g.ents ? g.ents.find(e=>(e.type==='block'||e.type==='mover') && e.s-S.s>18 && e.s-S.s<40) : null; if (near) break; }
  }
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  window.__silhouetteMask();comp.render();
  const vis = [];
  g.scene.traverse(o=>{ if(o.isMesh && o.material && o.material.map && o.geometry && o.geometry.type==='PlaneGeometry' && o.visible && o.geometry.parameters && Math.abs(o.geometry.parameters.width-1.5)<.01) vis.push([+o.position.x.toFixed(1),+o.position.y.toFixed(2),+o.position.z.toFixed(1)]); });
  return {img:c.toDataURL('image/jpeg',0.92), s:Math.round(S.s), arrowsVisible:vis.length, pos:vis};
});
fs.writeFileSync('/downloads/shots/arrows-L1.jpg',Buffer.from(out.img.split(',')[1],'base64'));
console.log('s=', out.s, 'arrows visible', out.arrowsVisible, JSON.stringify(out.pos));
b.disconnect();process.exit(0);
