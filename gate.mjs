import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage(); p.on('pageerror',e=>console.log('ERR',e.message)); await p.goto('http://127.0.0.1:8099/?test',{waitUntil:'load'});
console.log(new Date().toISOString());
for (const seed of [1,2,3]) {
 const r = await p.evaluate((seed)=>{ const g=__g; const col=g.collect(true); g.startRun(seed,0); for(let s=0;s<9000;s+=100) g.advance(s); g.collect(false); g.gen(9000);
  const v=g.validateList(col); const t=g.validate().track; return {v,t:{viol:t.violations,n:t.points}}; },seed);
 console.log('seed',seed,JSON.stringify(r));
}
await b.close();
