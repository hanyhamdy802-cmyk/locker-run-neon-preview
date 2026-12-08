import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const STATE=process.argv[2],PORT=+(process.argv[3]||4700);
const FR={rest:0,apex:11,desc:20,land:27}[STATE];
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':p.endsWith('.css')?'text/css':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:240,height:460,deviceScaleFactor:1});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const r=await pg.evaluate((fr)=>{const g=window.__g,S=g.S,V=window.__THREE.Vector3;g.startRun(777,0);S.invul=0;S.pu.shield=0;S.boostT=0;
 for(let i=0;i<70;i++)g.step(1/60);
 if(fr>0){S.y=.01;S.vy=10.526316;S.jumped=1;for(let i=0;i<fr;i++)g.step(1/60);}
 const R=window.__rider,pl=g.playerRef();pl.updateWorldMatrix(true,true);R.avatar.updateWorldMatrix(true,true);
 let lo=1e9;for(const f of R.feet){const v=new V();f.getWorldPosition(v);const ly=pl.worldToLocal(v.clone()).y;if(ly<lo)lo=ly;}
 const wp=new V();R.board.getWorldPosition(wp);wp.project(g.camera);
 return {state:'-',y:+S.y.toFixed(2),gap:+(lo-(R.board.position.y+R.DECK_TOP)).toFixed(3),ndc:[+wp.x.toFixed(2),+wp.y.toFixed(2)]}},FR);
await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
await new Promise(z=>setTimeout(z,400));
await pg.screenshot({path:'/downloads/b4-'+STATE+'.png'});
console.log(JSON.stringify(r));await b.close();srv.close();process.exit(0);
