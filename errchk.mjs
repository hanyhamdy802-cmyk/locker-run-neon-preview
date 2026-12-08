import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage();
pg.on('pageerror',e=>console.log('PAGEERROR:',e.message));
pg.on('console',m=>{ if(m.type()==='error') console.log('CONSOLE:',m.text().slice(0,300)); });
await pg.goto('http://localhost:8099/?test=1',{waitUntil:'load'});
await new Promise(r=>setTimeout(r,6000));
console.log('has __g:', await pg.evaluate(()=>!!window.__g));
await b.close(); process.exit(0);
