import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join(process.env.D||'dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4175);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4175/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const res=await pg.evaluate(()=>{const g=window.__g,S=g.S,T=g.THREE;const out=[];const LV=[0,1000,2500,5000,8000,12000];
 for(let L=0;L<6;L++){ g.startRun(12345+L, L?LV[L]+60:0); S.run=true;
  const samples=[];let first=null,maxGap=0,lastS=null;const kinds={};
  for(let f=0;f<60*14;f++){S.invul=999;g.upd(1/60);
   if(f%15===0){const v=new T.Vector3();let n=0,nearest=1e9;const seen=[];
    for(const e of g.entities()){if(e.type==='coin'||e.type==='pu'||e.alive===false||!e.m)continue;const ds=e.s-S.s;if(ds<0||ds>200)continue;
      e.m.getWorldPosition(v);v.project(g.camera);if(v.z>1||Math.abs(v.x)>1||v.y<-1||v.y>1)continue;n++;seen.push(ds);kinds[e.type]=(kinds[e.type]||0)+1;if(ds<nearest)nearest=ds;}
    samples.push({n,nearest:+nearest.toFixed(1)});}
  }
  const ns=samples.map(x=>x.n);out.push({L:L+1,min:Math.min(...ns),max:Math.max(...ns),avg:+(ns.reduce((a,b)=>a+b,0)/ns.length).toFixed(1),kinds,speed:+S.speed.toFixed(2)});}
 return out;});
console.log(JSON.stringify(res));console.log('errs',errs);await b.close();s.close();
