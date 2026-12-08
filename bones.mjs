import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4189);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.goto('http://localhost:4189/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
console.log(await pg.evaluate(()=>{const n=[];window.__rider.charLean.traverse(o=>{if(o.isBone)n.push(o.name)});return n.slice(0,40).join(',')}));await b.close();s.close();
