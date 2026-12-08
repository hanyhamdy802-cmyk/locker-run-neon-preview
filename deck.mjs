import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':p.endsWith('.css')?'text/css':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4254);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:240,height:460});
await pg.goto('http://localhost:4254/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S,V=window.__THREE.Vector3;
 const R=window.__rider;const board=R.board, avatar=R.avatar, DECK=R.DECK_TOP;
 const feet=[];avatar.traverse(o=>{if(o.isBone&&/(Left|Right)(Foot|ToeBase)$/.test(o.name))feet.push(o);});
 const gap=()=>{avatar.updateWorldMatrix(true,true);board.updateWorldMatrix(true,true);
  const pl=g.playerRef();pl.updateWorldMatrix(true,true);
  let lo=1e9;for(const f of feet){const v=new V();f.getWorldPosition(v);const ly=pl.worldToLocal(v.clone()).y;if(ly<lo)lo=ly;}
  return +(lo-(board.position.y+DECK)).toFixed(3);};
 const out={feet:feet.map(f=>f.name)};
 g.startRun(777,0);S.invul=0;S.pu.shield=0;S.boostT=0;
 for(let i=0;i<20;i++)g.step(1/60);out.rest=gap();
 const vals={rest:[],apex:[],desc:[],land:[]};
 for(let run=0;run<3;run++){
  g.startRun(777,0);S.invul=0;S.pu.shield=0;S.boostT=0;for(let i=0;i<10;i++)g.step(1/60);
  vals.rest.push(gap());
  S.y=.01;S.vy=10.526316;S.jumped=1;let best=-9,bi=0;
  for(let i=0;i<24;i++){g.step(1/60);const gg=gap();if(S.y>best){best=S.y;bi=i;}if(i===11)vals.apex.push(gg);if(i===20)vals.desc.push(gg);}
  let k=0;while(S.y>.02&&k++<60)g.step(1/60);vals.land.push(gap());
 }
 out.vals=vals;out.dbg={rest:window.__deckRest,boardY:+window.__rider.board.position.y.toFixed(3),hasFeet:!!window.__rider.feet};return out});
console.log(JSON.stringify(r));await b.close();srv.close();process.exit(0);
