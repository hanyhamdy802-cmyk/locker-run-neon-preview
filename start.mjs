import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4182);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});
await pg.goto('http://localhost:4182/',{waitUntil:'load'});await new Promise(r=>setTimeout(r,2500));
await pg.screenshot({path:'/downloads/start-screen.png'});
console.log(JSON.stringify(await pg.evaluate(()=>[...document.querySelectorAll('#start button,#start .wallet,#mute,#start p')].map(e=>{const r=e.getBoundingClientRect();return [e.id||e.className,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]}))));
await b.close();s.close();
