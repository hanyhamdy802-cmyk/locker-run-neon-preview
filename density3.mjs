import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join(process.env.D||'dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4175);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4175/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const res=await pg.evaluate(()=>{const g=window.__g,S=g.S;const out=[];const LV=[0,1000,2500,5000,8000,12000];
 for(let L=0;L<6;L++){ g.startRun(12345+L, L?LV[L]+60:0); S.run=true;const seen=new Map();const s0=S.s;
  for(let f=0;f<60*18;f++){S.invul=999;g.upd(1/60);if(f%30===0)for(const e of g.entities()){if(e.type==='coin'||e.type==='pu')continue;seen.set(e,[e.type,+e.s.toFixed(1)]);}}
  const arr=[...seen.values()].filter(x=>x[1]>=s0).sort((a,b)=>a[1]-b[1]);const hi=S.s;
  let mg=0,at=0;for(let i=1;i<arr.length;i++){const d=arr[i][1]-arr[i-1][1];if(d>mg){mg=d;at=arr[i-1][1]}}
  const P=g.pts();const gl=[];for(let i=1;i<arr.length;i++){const d=arr[i][1]-arr[i-1][1];if(d>22){const q=P[Math.floor((arr[i-1][1]+d/2)/2)]||{};gl.push(Math.round(d)+'@'+Math.round(arr[i-1][1])+':'+(q.kind||'?')+(q.intense?'!':''))}}const per100=[];for(let x=s0;x<hi-100;x+=100)per100.push(arr.filter(a=>a[0]!==undefined&&a[1]>=x&&a[1]<x+100).length);
  const kinds={};arr.forEach(a=>kinds[a[0]]=(kinds[a[0]]||0)+1);
  out.push({L:L+1,from:+s0.toFixed(0),to:+hi.toFixed(0),n:arr.length,first:arr.length?+(arr[0][1]-s0).toFixed(1):null,maxGap:+mg.toFixed(1),per100:per100.join(','),kinds,gl:gl.join(' '),gs:JSON.stringify(g.gateStats||{}).slice(0,150)});}
 return out;});
console.log(JSON.stringify(res));console.log('errs',errs);await b.close();s.close();
