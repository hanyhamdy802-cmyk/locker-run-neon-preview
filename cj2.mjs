import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4206);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:1});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4206/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
await pg.evaluate(()=>{const g=window.__g,S=g.S,T=window.__THREE;g.startRun(4321,100);S.pu.shield=0;S.boostT=0;S.invul=0;
 for(const ch of g.chunksRef())for(const e of ch.ents){if(e.type!=='coin'&&e.m){e.m.visible=false;e.s=-9999}}g.entities().length=0;
 const spec=[[0,0,16],[2,-1,16],[3,1,16],[4,-1,30],[5,0,30],[1,1,30]];
 for(const [v,lane,d] of spec){const o=g.OB.make(v);const f=g.sample(S.s+d);const p=f.p.clone().addScaledVector(f.R,lane*2.4);o.m.position.copy(p);const m=new T.Matrix4().makeBasis(f.R,f.U,f.F.clone().negate());o.m.quaternion.setFromRotationMatrix(m);g.scene.add(o.m)}
 for(let i=0;i<2;i++)g.render()});
await pg.screenshot({path:'/downloads/q-types.png'});
await pg.evaluate(()=>{const g=window.__g,S=g.S;S.invul=999;g.entities().length=0;g.act.jump();for(let i=0;i<18;i++)g.step(1/60)});
await pg.screenshot({path:'/downloads/q-jump2.png'});
console.log(JSON.stringify(errs));await b.close();srv.close();
