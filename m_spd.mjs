import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=4278;
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':p.endsWith('.css')?'text/css':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:240,height:460});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
const out=await pg.evaluate(()=>{const g=window.__g,S=g.S,LV=[0,1000,2500,5000,8000,12000],res=[];
 for(let l=0;l<6;l++){const at=LV[l]+40;g.startRun(777,at);S.invul=999;const base=g.speedAt(at);
  let n=0,top=0;for(let i=0;i<240;i++){g.step(1/60);n++;top=Math.max(top,S.speed);if(S.speed>=base*.95)break;}
  const accT=+(n/60).toFixed(2);
  for(let i=0;i<240;i++)g.step(1/60);
  res.push({L:l+1,base:+base.toFixed(1),steady:+S.speed.toFixed(1),accT,top:+top.toFixed(1)});}
 return res;});
console.log(JSON.stringify(out));await b.close();srv.close();process.exit(0);
