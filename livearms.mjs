import puppeteer from 'puppeteer-core';
import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:250000});
const pg=await b.newPage();
const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:60000});
const build=await pg.evaluate(()=>[...document.scripts].map(s=>s.src).filter(s=>/main-/.test(s)).join(','));
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:60000,polling:500}).catch(()=>{});
await new Promise(r=>setTimeout(r,2500));
const res=await pg.evaluate(()=>{
  const g=window.__g,S=g.S;
  S.paused=true;
  const step=(n)=>{for(let i=0;i<n;i++){S.paused=false;g.upd(1/60);S.paused=true;}};
  let guard=0; while(guard++<900&&S.s<70) step(4);
  const p=g.playerRef&&g.playerRef();
  const B={}; (p||window.__dbg.scene).traverse(o=>{if(o.isBone)B[o.name.replace(/^mixamorig/,'')]=o;});
  const V=p.position.constructor, v=new V();
  const loc=(bone)=>{bone.getWorldPosition(v);const t=v.clone();p.worldToLocal(t);return t;};
  const R=window.__dbg.renderer, comp=window.__dbg.composer, c=R.domElement;
  R.setPixelRatio(1); R.setSize(412,915,false); comp.setSize(412,915);
  comp.passes[0].camera.aspect=412/915; comp.passes[0].camera.updateProjectionMatrix();
  let best=null;
  for(let k=0;k<10;k++){
    step(5);
    window.__silhouetteMask(); comp.render();
    const hl=loc(B.LeftHand), hr=loc(B.RightHand);
    const spread=Math.abs(hl.y-hr.y);
    const shot=c.toDataURL('image/jpeg',0.95);
    const rec={spread:+spread.toFixed(2), L:+hl.y.toFixed(2), R:+hr.y.toFixed(2), shot};
    if(!best||rec.spread>best.spread) best=rec;
  }
  return {best, s:+S.s.toFixed(1), size:[c.width,c.height], err:window.__armErr||null};
});
fs.writeFileSync('/downloads/shots/live-arms.jpg',Buffer.from(res.best.shot.split(',')[1],'base64'));
delete res.best.shot;
// let the page run alone for 4 s: the loop must advance with nothing driving it
await pg.evaluate(()=>{window.__g.S.paused=false;});
const s0=await pg.evaluate(()=>+window.__g.S.s.toFixed(1));
await new Promise(r=>setTimeout(r,4000));
const s1=await pg.evaluate(()=>+window.__g.S.s.toFixed(1));
console.log('bundle='+build);
console.log('frame='+JSON.stringify(res.best),'canvas='+res.size.join('x'),'s='+res.s);
console.log('loop alone: '+s0+' -> '+s1);
console.log('pageerrors='+JSON.stringify(errs));
b.disconnect();process.exit(0);
