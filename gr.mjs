import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4202);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4202/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
await pg.evaluate(()=>{window.__tick=(n=1)=>{for(let i=0;i<n;i++)window.__g.step(1/60)}});
const r=await pg.evaluate(()=>{const g=window.__g,T=window.__THREE;const rows=[];
 for(const [seed,s0] of [[11,40],[222,1000],[33,2500],[44,5000],[55,8000],[66,12000]]){g.startRun(seed,s0);g.S.invul=999;window.__tick(2);
  for(const ch of g.chunksRef())for(const e of ch.ents){if(e.type==='coin'||e.type==='pu'||!e.m.parent||e.type==='mover')continue;
   e.m.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(e.m);const f=g.sample(e.s);const x=e.lane*2.4;const gy=f.p.y+f.R.y*x;
   const base=Math.min(bb.min.y);{const cm=+((bb.min.y-ch.grp.position.y-gy)*100).toFixed(1);if(Number.isFinite(cm))rows.push({t:e.type,cm,ch:e.m.children.length,py:+(e.m.position.y-gy).toFixed(3),sy:+e.m.scale.y.toFixed(2),sx:e.lane})}}}
 const v=rows.map(r=>r.cm);return {n:v.length,min:Math.min(...v),max:Math.max(...v),within1:v.filter(x=>Math.abs(x)<=1).length,within2:v.filter(x=>Math.abs(x)<=2).length,pyHist:(()=>{const h={};for(const r of rows){const k=Math.abs(r.py)<=.01?'<=1cm':Math.abs(r.py)<=.05?'<=5cm':'>5cm';h[k]=(h[k]||0)+1}return h})(),bad:rows.filter(r=>Math.abs(r.py)>.01).slice(0,6),hist:(()=>{const h={};for(const r of rows){const k=r.cm<-5?'<-5':r.cm<-1.5?'-5..-1.5':r.cm<=1.5?'ok':'>1.5';h[k]=(h[k]||0)+1}return h})()}});
console.log('GROUND '+JSON.stringify(r));
await b.close();srv.close();
