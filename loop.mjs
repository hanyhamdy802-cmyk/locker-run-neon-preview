import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage(); await p.setViewport({width:450,height:800}); p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://127.0.0.1:8099/?test',{waitUntil:'load'});
const info = await p.evaluate(()=>{ const g=__g; let found=null; for(let seed=4;seed<5&&!found;seed++){ g.startRun(seed,0); g.gen(3500); const pts=g.pts(); 
  for(let i=0;i<pts.length;i++) if(pts[i].kind==='loop'){ found={seed,i}; break; } }
  if(!found) return null; g.startRun(found.seed,0); g.gen(3500); const pts=g.pts(); let j=found.i; let e=j; while(pts[e+1]&&pts[e+1].kind==='loop')e++;
  // clearance: min distance between loop points that are >40 steps apart and road half-width
  let minD=1e9; for(let a=j;a<=e;a++)for(let c=a+30;c<=e;c++){minD=Math.min(minD,pts[a].p.distanceTo(pts[c].p));}
  const ent=pts[e].p.distanceTo(pts[j].p);
  return {seed:found.seed,start:j*2,end:e*2,steps:e-j+1,minSelfDist:+minD.toFixed(1),entryExit:+ent.toFixed(1),exitPitch:pts[e+1]?+pts[e+1].pitch.toFixed(3):null}; });
console.log(JSON.stringify(info));
if(info){ await p.evaluate((i)=>{__g.startRun(i.seed,i.start-70)},info);
 let k=0; for(let t=0;t<200;t++){ const shot=(t%40===0&&k<5);
  await p.evaluate((shot)=>{const g=__g,S=g.S; if(S.over){S.over=false;S.run=true} for(const o of g.entities()) if(o.type!=='coin'&&o.type!=='pu') o.s=-1e4; if(shot) g.step(1/30); else g.upd(1/30)},shot);
  if(shot) await p.screenshot({path:`/tmp/loop${k++}.png`}); }
 console.log(JSON.stringify(await p.evaluate(()=>({s:__g.S.s,over:__g.S.over})))); }
await b.close();

