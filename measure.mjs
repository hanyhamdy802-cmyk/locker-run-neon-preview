import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4174);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4174/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const r=await pg.evaluate(()=>{const {avatar,charLean,mixer,DECK_TOP,RIDER_SCALE}=window.__rider;const T=window.__g.THREE;const out=[];const m=charLean.children[0];
 const feet=[];m.traverse(o=>{if(o.isBone&&/(Left|Right)Foot$/.test(o.name))feet.push(o)});
 for(let k=0;k<12;k++){mixer.update(1.03/12);avatar.updateMatrixWorld(true);const v=new T.Vector3();let fx=0,fz=0;for(const f of feet){f.getWorldPosition(v);avatar.worldToLocal(v);fx+=v.x/2;fz+=v.z/2}
  const lowW=new T.Box3().setFromObject(m,true).min.y;const baseW=avatar.getWorldPosition(new T.Vector3()).y;
  out.push({fx:+(fx*RIDER_SCALE*100).toFixed(1),fz:+(fz*RIDER_SCALE*100).toFixed(1),low_cm:+((lowW-baseW-DECK_TOP*RIDER_SCALE)*100).toFixed(1)});}
 return out;});
console.log(JSON.stringify(r));console.log('errs',errs);await b.close();s.close();
