import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(fs.readFileSync(p))}catch{r.statusCode=404;r.end()}}).listen(4184);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});
await pg.goto('http://localhost:4184/',{waitUntil:'load'});await new Promise(r=>setTimeout(r,2000));
await pg.evaluate(()=>{document.getElementById('start').classList.add('hidden');document.getElementById('boot').classList.remove('hidden');document.getElementById('bootBar').style.width='42%';document.getElementById('bootPct').textContent='42%';document.getElementById('bootTxt').textContent='جارٍ التحميل… 42%'});
await pg.screenshot({path:'/downloads/loading-screen.png'});await b.close();s.close();
