import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4232);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:1});const errs=[];
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.type()+':'+m.text())});
await pg.goto('http://localhost:4232/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
await pg.evaluate(()=>{localStorage.setItem('lr6wallet','0');});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S;g.startRun(777,0);S.invul=0;S.pu.shield=0;S.boostT=0;
 for(let i=0;i<3;i++)g.step(1/60);
 S.coins=10;const ob=g.chunksRef().flatMap(c=>c.ents).filter(e=>e.type==='block'&&e.s>S.s+8).sort((a,b)=>a.s-b.s)[0];S.s=ob.s-9;S.lane=ob.lane;S.x=ob.lane*2.4;let n=0;while(!S.over&&n++<80)g.step(1/60);
 const res=document.getElementById('res').textContent, mis=document.getElementById('missions').textContent;
 const btns=[...document.querySelectorAll('#over button')].map(x=>({id:x.id,nodes:x.childNodes.length,text:x.textContent.trim()}));
 return {coins:S.coins,res,mis,wallet:localStorage.getItem('lr6wallet'),btns,
  bg:getComputedStyle(document.getElementById('over')).backgroundColor,
  hudHidden:document.getElementById('hud').classList.contains('hidden'),
  startHidden:document.getElementById('start').classList.contains('hidden')}});
console.log(JSON.stringify(r));
await pg.screenshot({path:'/downloads/s-over2.png'});
console.log('ERRS'+JSON.stringify(errs));await b.close();srv.close();
