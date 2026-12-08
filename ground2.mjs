import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4186);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4186/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const res=await pg.evaluate(()=>{const g=window.__g,S=g.S;const T={};const seen=new Set();
 for(const L of [0,1,3,4]){g.startRun(900+L,[0,1000,2500,5000,8000][L]+60);S.run=true;
 for(let f=0;f<60*14;f++){S.invul=999;g.upd(1/60);if(f%40)continue;
  for(const e of g.entities()){if(e.type==='coin'||e.type==='pu'||seen.has(e)||!e.m.parent)continue;seen.add(e);
   e.m.updateMatrixWorld(true);let low=1e9,worst=null;const v=new window.__v3();
   e.m.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.position)return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);if(v.y<low+.0001){low=Math.min(low,v.y)}}});
   // lowest vertices: sample those within 3cm of low
   const pts=[];e.m.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.position)return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);if(v.y<low+.03)pts.push([v.x,v.y,v.z])}});
   let d=[];for(const q of pts.slice(0,12)){const ry=g.roadHit(q[0],q[1],q[2]);if(ry!==null)d.push((q[1]-ry)*100)}
   if(!d.length)continue;const k=(e.m.userData&&e.m.userData.kind)||e.type+':h'+(e.h||0).toFixed(2)+'d'+(e.d||0).toFixed(2);(T[k]=T[k]||[]).push(Math.min(...d));if(k.startsWith('block:h1.35')&&Math.min(...d)<-8)(window.__dbg=window.__dbg||[]).push({s:+e.s.toFixed(0),lane:e.lane,d:d.map(x=>+x.toFixed(1)),wy:+(e.m.getWorldPosition(new window.__v3()).y).toFixed(3),gy:e.groundY,ry:g.roadHit(e.m.getWorldPosition(new window.__v3()).x,e.m.getWorldPosition(new window.__v3()).y,e.m.getWorldPosition(new window.__v3()).z),gpy:e.grp&&e.grp.position.y,pu:pts.slice(0,3).map(q=>+q[1].toFixed(2))})}}}
 console.log;const dbg=window.__dbg;return {dbg:(dbg||[]).slice(0,6),T:Object.fromEntries(Object.entries(T).map(([k,a])=>[k,{n:a.length,min:+Math.min(...a).toFixed(1),max:+Math.max(...a).toFixed(1),mean:+(a.reduce((x,y)=>x+y)/a.length).toFixed(1)}]))}});
console.log(JSON.stringify(res,null,0).replace(/\},/g,'},\n'));console.log(errs);await b.close();s.close();
