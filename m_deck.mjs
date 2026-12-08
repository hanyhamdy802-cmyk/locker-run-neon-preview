import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=+(process.argv[2]||4900);
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':p.endsWith('.css')?'text/css':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:240,height:460,deviceScaleFactor:1});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const out=await pg.evaluate(()=>{const g=window.__g,S=g.S,V=window.__THREE.Vector3,res=[],sg=window.__soleGap;
 for(let run=0;run<3;run++){
  g.startRun(777,0);S.invul=0;S.pu.shield=0;S.boostT=0;
  for(let i=0;i<70;i++)g.step(1/60);
  const R=window.__rider,pl=g.playerRef();
  const m=(tag)=>{pl.updateWorldMatrix(true,true);R.avatar.updateWorldMatrix(true,true);
   let lo=1e9;for(const f of R.feet){const v=new V();f.getWorldPosition(v);const ly=pl.worldToLocal(v.clone()).y;if(ly<lo)lo=ly;}
   const top=R.board.position.y+R.DECK_TOP;
   return {tag,bone:+(lo-top).toFixed(3),sole:+((lo+0)-top).toFixed(3),y:+S.y.toFixed(2)};};
  const a=m('rest');
  S.y=.01;S.vy=10.526316;S.jumped=1;let n=0;while(S.vy>0.2&&n<60){g.step(1/60);n++}
  const ap=m('apex');
  let k=0;while(S.vy>-6&&k<60){g.step(1/60);k++}
  const ds=m('desc');
  let q=0;while(S.y>0.02&&q<60){g.step(1/60);q++}
  const ld=m('land');
  res.push({run,soleGap:0,rest:a,apex:ap,desc:ds,land:ld});
 }
 return res;});
console.log(JSON.stringify(out,null,0));await b.close();srv.close();process.exit(0);
