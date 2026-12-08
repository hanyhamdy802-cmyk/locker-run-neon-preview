import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5223, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,2500));

async function contact(L,wantLethal){
  const setup=await pg.evaluate((L,want)=>{
    const g=window.__g; window.__startLevel(L); const S=g.S; S.paused=false; S.invul=99999; S.hits=0; S.over=false; S.overT=0;
    S.pu={shield:0,magnet:0,speed:0}; S.boostT=0;
    const seen=new Map();
    for(let s=0;s<1600;s+=10){ g.advance(s); for(const e of g.entities()) if(e.type==='block') seen.set(Math.round(e.s)+'|'+e.lane,e); }
    const all=[...seen.values()].sort((a,b)=>a.s-b.s);
    let tgt=null;
    for(const e of all){ if(e.s<150) continue; if(!!e.lethal!==!!want) continue;
      if(all.some(o=>o.lane===e.lane&&o.s>e.s-46&&o.s<e.s-1)) continue; tgt=e; break; }
    if(!tgt) return {err:'no target'};
    const startS=tgt.s-44; g.advance(startS);
    S.lane=tgt.lane; S.lx0=tgt.lane*2.4; S.lt=9; S.x=tgt.lane*2.4; S.y=0; S.vy=0;
    S.speed=g.speedAt(startS); S.invul=0; S.hits=0; S.over=false; S.overT=0; S.pu={shield:0,magnet:0,speed:0}; S.boostT=0;
    window.__T={tgtS:tgt.s,lane:tgt.lane,lethal:!!tgt.lethal,minD:1e9,f:0};
    return {tgtS:+tgt.s.toFixed(1),lane:tgt.lane,lethal:!!tgt.lethal,startS:+startS.toFixed(1)};
  },L,wantLethal);
  if(setup.err) return {case:`L${L} ${wantLethal?'red':'plain'}`,...setup};
  let shotAt=null;
  for(let f=0;f<400;f++){
    const st=await pg.evaluate(()=>{ const g=window.__g,S=g.S,T=window.__T; S.pu={shield:0,magnet:0,speed:0}; S.boostT=0; g.upd(1/60);
      T.minD=Math.min(T.minD,Math.abs(T.tgtS-S.s)); T.f++; return {hits:S.hits||0,over:!!S.over}; });
    if(st.over||st.hits>0){ shotAt=f; break; }
  }
  const fin=await pg.evaluate(()=>({hits:window.__g.S.hits||0,over:!!window.__g.S.over,minD:+window.__T.minD.toFixed(2)}));
  const png=`/downloads/leth-${wantLethal?'red':'plain'}-L${L}.png`; if(shotAt!==null) await pg.screenshot({path:png});
  return {case:`L${L} ${wantLethal?'red':'plain'}`,...setup,...fin,shotAt,png:shotAt!==null?png:null};
}
const rows=[];
for(const want of [true,false]) for(const L of [1,2,3,4,5,6]) rows.push(await contact(L,want));
for(const r of rows) console.log(JSON.stringify(r));

// 600 m pickup appearance: find one pickup of each kind in the generated track, stand 600 m back in its lane, measure its on-screen size
const pu=await pg.evaluate(()=>{
  const g=window.__g, S=g.S; window.__startLevel(1); S.paused=false; S.invul=99999;
  const seen=new Map();
  for(let s=0;s<6000;s+=10){ g.advance(s); for(const e of g.entities()) if(e.type==='pu') seen.set(e.kind+'|'+Math.round(e.s),e); }
  const all=[...seen.values()];
  const out={};
  for(const kind of ['shield','magnet','speed','boost']){
    const e=all.find(x=>x.kind===kind); if(!e){ out[kind]={err:'none in track'}; continue; }
    out[kind]={s:Math.round(e.s), lane:e.lane, meshChildren:e.m.children.length};
  }
  window.__PU=all.map(x=>({kind:x.kind,s:x.s,lane:x.lane}));
  return out;
});
console.log('PUINDEX',JSON.stringify(pu));
const shots=[];
for(const kind of ['shield','magnet','speed','boost']){
  const r=await pg.evaluate((kind)=>{
    const g=window.__g,S=g.S,T=window.__THREE; const idx=window.__PU.filter(x=>x.kind===kind);
    if(!idx.length) return {err:'none'};
    const tgt=idx[0]; const back=600; const startS=Math.max(0,tgt.s-back);
    g.advance(startS); S.lane=tgt.lane; S.lx0=tgt.lane*2.4; S.lt=9; S.x=tgt.lane*2.4; S.y=0;
    S.pu={shield:0,magnet:0,speed:0}; S.boostT=0; S.invul=99999;
    for(let i=0;i<4;i++) g.upd(1/60);
    // find the live entity and measure its projected size
    const e=g.entities().find(x=>x.type==='pu'&&x.kind===kind&&Math.abs(x.s-tgt.s)<2);
    let px=null, dist=null;
    if(e){ const box=new T.Box3().setFromObject(e.m); const sph=box.getBoundingSphere(new T.Sphere());
      const cam=g.camera; const c=sph.center.clone(); const v=c.clone().project(cam); const rgt=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0).multiplyScalar(sph.radius);
      const p2=c.clone().add(rgt).project(cam); px=+(Math.abs(p2.x-v.x)*window.innerWidth/2).toFixed(2); dist=+c.distanceTo(cam.position).toFixed(1); }
    return {kind, actualDist:dist, radiusPx:px, note:'radiusPx is CSS px at devicePixelRatio 2'};
  },kind);
  await pg.screenshot({path:`/downloads/pu-${kind}-600.png`});
  shots.push({...r, png:`/downloads/pu-${kind}-600.png`});
}
for(const s of shots) console.log('SHOT',JSON.stringify(s));
console.log('ERRS',JSON.stringify(errs.slice(0,4)));
await b.close(); srv.close(); process.exit(0);
