import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4241);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const errs=[];
async function shot(name, fn){ const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
  pg.on('pageerror',e=>errs.push(name+':'+e.message));
  await pg.goto('http://localhost:4241/?test=1',{waitUntil:'load'});
  await pg.waitForFunction(()=>window.__g,{timeout:60000}); await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
  const r=await pg.evaluate(fn);
  const cdp=await pg.createCDPSession(); const {data}=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:false});
  fs.writeFileSync('/downloads/'+name+'.png',Buffer.from(data,'base64'));
  await pg.close(); return r; }
const r1=await shot('v6-start',()=>{ return {phase:'start'} });
const r2=await shot('v6-mid',()=>{const g=window.__g,S=g.S;g.startRun(777,2);S.invul=999;S.pu.shield=0;S.boostT=0;for(let i=0;i<120;i++)g.step(1/60);
  return {s:Math.round(S.s),speed:+S.speed.toFixed(1),lines:document.getElementById('slines').style.opacity,posts:window.__groundStats?window.__groundStats.length:0}});
const r3=await shot('v6-jump',()=>{const g=window.__g,S=g.S;g.startRun(777,2);S.invul=999;S.pu.shield=0;S.boostT=0;for(let i=0;i<100;i++)g.step(1/60);
  g.act.jump();for(let i=0;i<18;i++)g.step(1/60);return {y:+S.y.toFixed(2),speed:+S.speed.toFixed(1)}});
console.log(JSON.stringify({r1,r2,r3,errs}));await b.close();srv.close();process.exit(0);
