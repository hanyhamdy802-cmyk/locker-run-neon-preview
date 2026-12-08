import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage(); await p.setViewport({width:450,height:800}); p.on('pageerror',e=>console.log('ERR',e.message)); p.on('console',m=>{if(m.type()==='error')console.log(m.text())});
await p.goto('http://127.0.0.1:8099/?test',{waitUntil:'load'});
for (const [L,s] of [[2,2640]]) { await p.evaluate((s)=>__g.startRun(31,s),s); for(let i=0;i<60;i++) await p.evaluate(()=>{const g=__g,S=g.S;if(S.over){S.over=false;S.run=true}; const ob=g.entities().filter(e=>!['coin','pu'].includes(e.type)&&e.s>S.s&&e.s-S.s<10);for(const o of ob)o.s=-1e4; g.step(1/30)}); await p.screenshot({path:`/tmp/v${L}.png`}); }
await b.close();
