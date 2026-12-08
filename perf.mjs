import puppeteer from 'puppeteer-core';
const prof=process.argv[2]||'HIGH';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-precise-memory-info']});
const p=await b.newPage(); await p.setViewport({width:450,height:800,deviceScaleFactor:1}); p.on('pageerror',e=>console.log('ERR',e.message));
const t0=Date.now(); await p.goto(`http://127.0.0.1:8099/?test&q=${prof}`,{waitUntil:'load'}); await p.waitForFunction(()=>window.__g); const ready=Date.now()-t0;
const out=[];
for (const [name,seed,s0] of [['L1',11,0],['L1',12,0],['L4',21,5000],['L4',22,5000],['L6',31,12000],['L6',32,12000]]) {
 const r = await p.evaluate(([seed,s0])=>{const g=__g; g.startRun(seed,s0); const a=[]; let ms=[]; for(let t=0;t<60;t++){ for(const o of g.entities()) if(o.type!=='coin'&&o.type!=='pu') o.s=-1e4; g.upd(1/30); if(t%20===19){ const a0=performance.now(); g.render(); ms.push(performance.now()-a0); a.push(g.info()); } } return {calls:Math.max(...a.map(x=>x.calls)),tris:a[2].tris,geos:a[2].geos,tex:a[2].tex,ms:+(ms.reduce((x,y)=>x+y)/ms.length).toFixed(1),heapMB:+(performance.memory.usedJSHeapSize/1048576).toFixed(1),pr:window.devicePixelRatio};},[seed,s0]);
 out.push({profile:prof,level:name,seed,...r});
}
console.log(JSON.stringify({ready_ms:ready,rows:out}));
await b.close();
