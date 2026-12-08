import puppeteer from 'puppeteer-core'; import {spawn} from 'child_process';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for (const [w,h,n] of [[450,800,'portrait'],[960,540,'wide']]) {
 const p=await b.newPage(); await p.setViewport({width:w,height:h}); p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto('http://127.0.0.1:8099/?test',{waitUntil:'load'}); await p.evaluate(()=>__g.step(1/30)); await p.screenshot({path:`/tmp/${n}-start.png`});
 await p.evaluate(()=>__g.startRun(99,2495)); for(let i=0;i<80;i++) await p.evaluate(()=>__g.step(1/30)); await p.screenshot({path:`/tmp/${n}-play.png`}); }
await b.close();
