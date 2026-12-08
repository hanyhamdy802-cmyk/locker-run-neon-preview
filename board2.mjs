import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=4501;
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':p.endsWith('.css')?'text/css':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const info=await pg.evaluate(()=>{const g=window.__g,S=g.S,V=window.__THREE.Vector3;
 g.startRun(777,0);S.invul=0;S.pu.shield=0;S.boostT=0;
 for(let i=0;i<90;i++)g.step(1/60);
 const R=window.__rider,pl=g.playerRef();pl.updateWorldMatrix(true,true);R.avatar.updateWorldMatrix(true,true);
 const V3=window.__THREE.Vector3;
 const proj=(o)=>{const v=new V3();o.getWorldPosition(v);v.project(g.camera);return [v.x,v.y]};
 const bp=proj(R.board), hp=proj(R.avatar);
 let lo=1e9;for(const f of R.feet){const v=new V3();f.getWorldPosition(v);const ly=pl.worldToLocal(v.clone()).y;if(ly<lo)lo=ly;}
 return {boardNDC:bp,headNDC:hp,y:+S.y.toFixed(2),gap:+(lo-(R.board.position.y+R.DECK_TOP)).toFixed(3)}});
const clip=(ndc)=>({x:Math.max(0,Math.round((ndc[0]+1)/2*390-90)),y:Math.max(0,Math.round((1-(ndc[1]+1)/2)*844-110)),width:180,height:220});
await pg.screenshot({path:'/downloads/b2-rest.png',clip:clip(info.boardNDC)});
const ap=await pg.evaluate(()=>{const g=window.__g,S=g.S,V3=window.__THREE.Vector3,R=window.__rider,pl=g.playerRef();
 S.y=.01;S.vy=10.526316;S.jumped=1;let n=0;while(S.vy>0.2&&n<60){g.step(1/60);n++}
 pl.updateWorldMatrix(true,true);R.avatar.updateWorldMatrix(true,true);
 const v=new V3();R.board.getWorldPosition(v);v.project(g.camera);
 let lo=1e9;for(const f of R.feet){const w=new V3();f.getWorldPosition(w);const ly=pl.worldToLocal(w.clone()).y;if(ly<lo)lo=ly;}
 return {n,y:+S.y.toFixed(2),gap:+(lo-(R.board.position.y+R.DECK_TOP)).toFixed(3),ndc:[v.x,v.y]}});
await pg.screenshot({path:'/downloads/b2-apex.png',clip:clip(ap.ndc)});
const ld=await pg.evaluate(()=>{const g=window.__g,S=g.S,V3=window.__THREE.Vector3,R=window.__rider,pl=g.playerRef();
 let n=0;while(S.y>0.02&&n<60){g.step(1/60);n++}
 for(let i=0;i<3;i++)g.step(1/60);
 pl.updateWorldMatrix(true,true);R.avatar.updateWorldMatrix(true,true);
 const v=new V3();R.board.getWorldPosition(v);v.project(g.camera);
 let lo=1e9;for(const f of R.feet){const w=new V3();f.getWorldPosition(w);const ly=pl.worldToLocal(w.clone()).y;if(ly<lo)lo=ly;}
 return {n,y:+S.y.toFixed(2),gap:+(lo-(R.board.position.y+R.DECK_TOP)).toFixed(3),ndc:[v.x,v.y]}});
await pg.screenshot({path:'/downloads/b2-land.png',clip:clip(ld.ndc)});
console.log('REST'+JSON.stringify(info));console.log('APEX'+JSON.stringify(ap));console.log('LAND'+JSON.stringify(ld));
await b.close();srv.close();process.exit(0);
