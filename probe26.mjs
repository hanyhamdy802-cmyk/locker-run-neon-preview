import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage(); await p.setViewport({width:390,height:844});
await p.goto('http://127.0.0.1:8099/?test',{waitUntil:'load'});
await p.waitForFunction(()=>window.__g,{timeout:60000});
const r=await p.evaluate(()=>{const g=window.__g,S=g.S;
  g.startRun(101,0); S.run=true; g.advance(190);
  for(let i=0;i<30;i++){S.invul=1e9;g.upd(1/30);}
  const all=g.entities().filter(e=>!['coin','pu'].includes(e.type));
  const near=all.filter(e=>e.s>195&&e.s<245).sort((a,b)=>a.s-b.s).map(e=>({t:e.type,lane:e.lane,s:+e.s.toFixed(1),h:e.h,d:e.d,vis:e.m.visible,sight:g.sightOK(e)}));
  const cl=near.filter(e=>Math.abs(e.s-217)<6);
  return {s:+S.s.toFixed(0), lane:S.lane, speed:+S.speed.toFixed(1), near, cluster:cl, reactFloorL1:0.55, horizon:+(S.speed*1.2).toFixed(1)};});
console.log(JSON.stringify(r).slice(0,1800));
await b.close(); process.exit(0);
