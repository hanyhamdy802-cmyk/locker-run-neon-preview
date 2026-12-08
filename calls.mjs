import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage(); await p.setViewport({width:450,height:800}); p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://127.0.0.1:8099/?test',{waitUntil:'load'});
for (const [name,seed,s0] of [['L1',11,0],['L4',21,5000],['L6',31,12000]]) {
 const r = await p.evaluate(([seed,s0])=>{const g=__g,S=g.S; g.startRun(seed,s0); const a=[]; for(let t=0;t<90;t++){ for(const o of g.entities()) if(o.type!=='coin'&&o.type!=='pu') o.s=-1e4; g.upd(1/30); if(t%30===29){ g.render(); a.push(g.info()); } } return a;},[seed,s0]);
 console.log(name, JSON.stringify(r.map(x=>x.calls)), 'tris',r[2].tris,'geos',r[2].geos);
}
await b.close();
