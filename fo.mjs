import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage(); p.on('pageerror',e=>console.log('ERR',e.message)); await p.goto('http://127.0.0.1:8099/?test',{waitUntil:'load'});
const r=await p.evaluate(()=>{const g=__g,S=g.S; window.__rebaseAt=150; g.startRun(2,0); let maxJump=0,prev=null,minD=1e9,maxD=0,frames=0,maxPosLen=0;
 for(let i=0;i<2600&&!S.over;i++){ const ob=g.entities().filter(e=>!['coin','pu'].includes(e.type)&&e.s>S.s-1&&e.s-S.s<22&&e.m.visible).sort((a,b)=>a.s-b.s); const blocked=new Set(ob.filter(x=>x.type==='wall').map(x=>x.lane)); const o=ob[0];
  if(o){ if(o.type==='bar'){ if(o.s-S.s<8) g.act.down(); } else if(o.type==='block'){ if(o.lane===S.lane && o.s-S.s<Math.max(6.5,S.speed*.3)) g.act.jump(); } else if(o.type==='mover'){ if(S.lane<1 && o.s-S.s<20) g.act.right(); } else if(o.type==='wall'){ if(blocked.has(S.lane)){const fr=[-1,0,1].find(l=>!blocked.has(l)); S.lane+=Math.sign(fr-S.lane);} } }
  const before=g.sample(S.s).p.clone(); g.upd(1/30); const f=g.sample(S.s); const pl=g.camera.position.distanceTo(f.p); minD=Math.min(minD,pl); maxD=Math.max(maxD,pl); maxPosLen=Math.max(maxPosLen,f.p.length()); frames++; }
 return {rebases:g.rebases(),over:S.over,s:Math.round(S.s),frames,camDistMin:+minD.toFixed(1),camDistMax:+maxD.toFixed(1),maxPlayerCoord:Math.round(maxPosLen)}});
console.log(JSON.stringify(r)); await b.close();
