import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage(); p.on('pageerror',e=>console.log('ERR',e.message)); await p.goto('http://127.0.0.1:8099/?test',{waitUntil:'load'});
console.log(new Date().toISOString());
for (const seed of [1,2,3]) { const r=await p.evaluate((seed)=>{ const g=__g; g.startRun(seed,0); g.gen(9000); const t=g.validate(); return t; },seed); console.log('seed',seed,JSON.stringify(r)); }
console.log(JSON.stringify(await p.evaluate(()=>__g.CC)));
await b.close();
