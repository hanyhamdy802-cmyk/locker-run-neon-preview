/* Gameplay clip from the LIVE page: world stepped 1/12 s at a time (paused between steps so the
   rAF loop adds nothing), composed and read back at 176x391, upscaled later to 412x916. */
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const FD='/tmp/lrclip4'; fs.mkdirSync(FD,{recursive:true});
const START=Number(process.env.START||0), CHUNK=Number(process.env.CHUNK||72), RW=176, RH=391;
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:600000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
const ready=await pg.evaluate(()=>!!(window.__avatar&&window.__avatar.ready));console.log('ready',ready);
if(!ready){b.disconnect();process.exit(2);}
await pg.evaluate((RW,RH,START)=>{
  const g=window.__g,S=g.S;
  if(START===0){window.__startLevel(1);}
  S.invul=1e9; window.__outlineOn=true; window.__dbg.bloomPass.enabled=true;
  window.__dbg.renderer.setPixelRatio(1); window.__dbg.renderer.setSize(RW,RH,false);
  window.__dbg.composer.setSize(RW,RH);
  window.__dbg.composer.passes[0].camera.aspect=412/915;
  window.__dbg.composer.passes[0].camera.updateProjectionMatrix();
  S.paused=true;
},RW,RH,START);
const res=await pg.evaluate((START,CHUNK,RW,RH)=>{
  const S=window.__g.S,g=window.__g,c=window.__dbg.renderer.domElement,dt=1/12;
  const out=[],marks=[],ts=[];
  for(let i=START;i<START+CHUNK;i++){
    S.paused=false;S.invul=1e9;
    if(i===20)g.act.right(); if(i===34)g.act.left(); if(i===46)g.act.jump(); if(i===58)g.act.down(); if(i===72)g.act.right();
    const a=performance.now(); g.upd(dt); S.paused=true;
    window.__silhouetteMask();window.__composer.render();
    out.push(c.toDataURL('image/jpeg',0.88).split(',')[1]); ts.push(Math.round(performance.now()-a));
    marks.push({i,s:Math.round(S.s),slide:+S.slide.toFixed(2),y:+S.y.toFixed(2),lane:S.lane});
  }
  return {out,marks,ts};
},START,CHUNK,RW,RH);
console.log('frames',res.out.length,'ms/frame',res.ts.slice(0,3),'total',res.ts.reduce((a,b)=>a+b,0));
res.out.forEach((d,k)=>fs.writeFileSync(`${FD}/c${String(START+k).padStart(4,'0')}.jpg`,Buffer.from(d,'base64')));
console.log('marks',JSON.stringify(res.marks.filter(m=>m.i%6===0||m.slide>0||m.y>0).slice(0,14)));
b.disconnect();process.exit(0);
