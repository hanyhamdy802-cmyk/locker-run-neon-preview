import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5226, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,2000));
// natural run: drive forward, steer into the first matching car, drop invulnerability 30 m out, stop ON the contact frame
async function contact(L,want){
  const r=await pg.evaluate((L,want)=>{
    const g=window.__g; window.__startLevel(L); const S=g.S; S.paused=false; S.invul=99999; S.hits=0; S.over=false; S.overT=0;
    S.pu={shield:0,magnet:0,speed:0}; S.boostT=0;
    let tgt=null, frame=0, contactFrame=-1, laneSet=0;
    for(let f=0;f<9000;f++){
      S.pu={shield:0,magnet:0,speed:0}; S.boostT=0;
      const live=g.entities().filter(e=>e.type==='block');
      if(!tgt){ // pick the first matching car that is close enough to reach and has a clear same-lane run to it
        const cands=live.filter(e=>e.s>S.s+18&&e.s<S.s+70&&!!e.lethal===!!want).sort((a,b)=>a.s-b.s);
        for(const e of cands){ const blk=live.some(o=>o.lane===e.lane&&o.s>S.s-1&&o.s<e.s-2); if(blk) continue; tgt=e; break; }
      }
      if(tgt){ const d=tgt.s-S.s;
        if(d<40&&d>0){ if(S.lane!==tgt.lane){ S.lane=tgt.lane; S.lx0=S.x; S.lt=0; laneSet++; } if(S.invul>0&&S.invul<90000){} }
        if(d<28&&d>0){ S.invul=0; } }
      g.upd(1/60); frame=f;
      if((S.hits||0)>0||S.over){ contactFrame=f; break; }
      if(tgt&&S.s>tgt.s+6){ tgt=null; } // missed it, look again
    }
    return {tgtS:tgt?+tgt.s.toFixed(1):null, lane:tgt?tgt.lane:null, lethal:tgt?!!tgt.lethal:null,
            hits:S.hits||0, over:!!S.over, frame:contactFrame, s:+S.s.toFixed(1), laneSet};
  },L,want);
  const png=`/downloads/leth-${want?'red':'plain'}-L${L}.png`;
  if(r.frame>=0) await pg.screenshot({path:png});
  return {case:`L${L} ${want?'red':'plain'}`, ...r, png:r.frame>=0?png:null};
}
for(const want of [true,false]) for(const L of [1,2,3,4,5,6]) console.log(JSON.stringify(await contact(L,want)));
// pickup size at 600 m: project each pickup's own bounding sphere
const pus=await pg.evaluate(()=>{
  const g=window.__g, S=g.S, T=window.__THREE; window.__startLevel(1); S.paused=false; S.invul=99999;
  const out=[];
  for(const kind of ['shield','magnet','speed']){
    let best=null;
    for(const off of [0,400,800,1200,1600,2000,2400,2800,3200,3600,4000,4400,4800,5200]){
      g.advance(off); const live=g.entities().filter(e=>e.type==='pu'&&e.kind===kind&&e.s>S.s+520&&e.s<S.s+700);
      if(live.length){ best=live[0]; break; }
    }
    if(!best){ out.push({kind, err:'no pickup in 600 m window'}); continue; }
    g.advance(best.s-600); S.lane=best.lane; S.lx0=best.lane*2.4; S.lt=9; S.x=best.lane*2.4; S.y=0;
    for(let i=0;i<3;i++) g.upd(1/60);
    const live=g.entities().find(e=>e.type==='pu'&&e.kind===kind&&Math.abs(e.s-best.s)<3);
    if(!live){ out.push({kind, err:'not live after positioning', s:best.s}); continue; }
    const box=new T.Box3().setFromObject(live.m); const sph=box.getBoundingSphere(new T.Sphere());
    const cam=g.camera, c=sph.center.clone(), v=c.clone().project(cam);
    const right=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0).multiplyScalar(sph.radius);
    const p2=c.clone().add(right).project(cam);
    const up2=c.clone().add(new T.Vector3().setFromMatrixColumn(cam.matrixWorld,1).multiplyScalar(sph.radius)).project(cam);
    out.push({kind, dist:+c.distanceTo(cam.position).toFixed(1), s:Math.round(live.s), lane:live.lane,
      radiusCSSpx:+(Math.abs(p2.x-v.x)*window.innerWidth/2).toFixed(2),
      radiusCSSpxY:+(Math.abs(up2.y-v.y)*window.innerHeight/2).toFixed(2),
      diameterDevicePx:+(Math.abs(p2.x-v.x)*window.innerWidth).toFixed(1), dpr:window.devicePixelRatio});

  }
  return out;
});
for(const p of pus) console.log('PU600',JSON.stringify(p));
console.log('ERRS',JSON.stringify(errs.slice(0,3)));
await b.close(); srv.close(); process.exit(0);
