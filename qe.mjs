import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=4980;
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':p.endsWith('.css')?'text/css':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await new Promise(r=>setTimeout(r,6000));
const st=await pg.evaluate(()=>({rider:!!window.__rider,brand:window.__brand||null}));
console.log(JSON.stringify({st,errs:errs.slice(0,3)}));await b.close();srv.close();process.exit(0);
