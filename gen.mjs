import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4217);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:200,height:400});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4217/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S;g.startRun(777,0);S.invul=999;S.pu.shield=0;
 const seen=new Map();
 let guard=0;while(S.s<260&&guard++<4000){g.step(1/60);for(const ch of g.chunksRef())for(const e of ch.ents){const k=e.type+':'+e.s.toFixed(2)+':'+(e.lane!==undefined?e.lane:e.x);if(!seen.has(k))seen.set(k,{t:e.type,s:+e.s.toFixed(2),lane:e.lane,x:e.x===undefined?null:+e.x.toFixed(2)})}}
 const all=[...seen.values()];const coins=all.filter(a=>a.t==='coin'),obs=all.filter(a=>a.t!=='coin');
 const laneOf=c=>c.lane!==undefined?c.lane:(c.x===null?0:Math.round(c.x/2.4));
 const first200=coins.filter(c=>c.s<=200);const perLane={};for(const c of first200){const L=laneOf(c);perLane[L]=(perLane[L]||0)+1}
 const mine=first200.filter(c=>laneOf(c)===0).map(c=>c.s).sort((a,b)=>a-b);
 const gapsMine=mine.slice(1).map((v,i)=>+(v-mine[i]).toFixed(1));
 const ob=obs.filter(o=>o.s<=260).sort((a,b)=>a.s-b.s);
 const obGap=ob.slice(1).map((v,i)=>+(v.s-ob[i].s).toFixed(1));
 const byLane={};for(const o of ob){const L=o.lane!==undefined?o.lane:Math.round((o.x||0)/2.4);(byLane[L]=byLane[L]||[]).push(o.s)}
 const laneGaps={};for(const L in byLane){const a=byLane[L].sort((x,y)=>x-y);laneGaps[L]=a.slice(1).map((v,i)=>+(v-a[i]).toFixed(1))}
 return {total:all.length,coins:coins.length,obs:obs.length,coinsFirst200:first200.length,perLane,coinSpacingLane0:gapsMine.slice(0,20),firstCoin:mine[0],firstObstacle:ob[0]&&ob[0].s,maxGapSameLane:Math.max(...Object.values(laneGaps).flat().concat([0])),laneGaps,maxObGap:Math.max(...obGap.concat([0])),edgeX:ob.map(o=>o.x).filter(x=>x!==null&&Math.abs(Math.abs(x)-3.1)<0.05).length,dist:+S.s.toFixed(1)}});
console.log(JSON.stringify(r));console.log('ERRS'+JSON.stringify(errs));await b.close();srv.close();
