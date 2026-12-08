import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const name=process.argv[2], mode=process.argv[3];
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4242);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:300,height:600,deviceScaleFactor:1});
await pg.goto('http://localhost:4242/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const r=await pg.evaluate((mode)=>{window.requestAnimationFrame=()=>0; /* stop the rAF loop: a running loop plus a manual step backlog wedged the compositor and the screenshot never returned */
 const g=window.__g,S=g.S;
 if(mode==='start'){g.S.s=0;return {mode}};
 g.startRun(777,0);S.invul=999;S.pu.shield=0;S.boostT=0;
 const n=mode==='jump'?70:150; for(let i=0;i<n;i++)g.step(1/60);
 if(mode==='jump'){g.act.jump();for(let i=0;i<18;i++)g.step(1/60);}
 return {s:Math.round(S.s),speed:+S.speed.toFixed(1),y:+S.y.toFixed(2),lines:document.getElementById('slines').style.opacity}},mode);
console.log('R'+JSON.stringify(r));
const url=await pg.evaluate(()=>{const g=window.__g;g.render();return g.renderer.domElement.toDataURL('image/png')});
fs.writeFileSync('/downloads/'+name+'.png',Buffer.from(url.split(',')[1],'base64'));
fs.writeFileSync('/downloads/'+name+'.png',Buffer.from(url.split(',')[1],'base64'));
console.log('SHOT '+fs.statSync('/downloads/'+name+'.png').size);
await b.close();srv.close();process.exit(0);
