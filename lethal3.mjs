import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5222, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,2500));
async function run(L,wantLethal){
  const setup=await pg.evaluate((L,want)=>{
    const g=window.__g; window.__startLevel(L); const S=g.S; S.paused=false; S.invul=99999; S.hits=0; S.over=false; S.overT=0;
    const seen=new Map();
    for(let s=0;s<1400;s+=10){ g.advance(s); for(const e of g.entities()) if(e.type==='block') seen.set(Math.round(e.s)+'|'+e.lane,e); }
    const all=[...seen.values()].sort((a,b)=>a.s-b.s);
    let tgt=null;
    for(const e of all){ if(e.s<140) continue; if(!!e.lethal!==!!want) continue;
      const near=all.filter(o=>o.lane===e.lane&&o.s>e.s-50&&o.s<e.s); if(near.length) continue; // clean same-lane approach
      tgt=e; break; }
    if(!tgt) return {err:'no target for want='+want};
    const startS=tgt.s-44; g.advance(startS);
    S.lane=tgt.lane; S.lx0=tgt.lane*2.4; S.lt=9; S.x=tgt.lane*2.4; S.y=0;
    S.speed=g.speedAt(startS); S.invul=0; S.hits=0; S.over=false; S.overT=0;
    window.__T={s0:startS, tgtS:tgt.s, lane:tgt.lane, lethal:!!tgt.lethal, ref:tgt, minD:1e9, hitFrame:-1, overFrame:-1, sEnd:startS, spd0:S.speed};
    return {s0:startS, tgtS:tgt.s, lane:tgt.lane, lethal:!!tgt.lethal};
  },L,wantLethal);
  if(setup.err) return {...setup, case:`L${L} ${wantLethal?'red':'plain'}`};
  let shotAt=null;
  for(let f=0;f<400;f++){
    const st=await pg.evaluate(()=>{ const g=window.__g,S=g.S,T=window.__T; g.upd(1/60);
      const d=Math.abs(T.tgtS-S.s); if(d<T.minD)T.minD=d;
      if((S.hits||0)>0&&T.hitFrame<0)T.hitFrame=T.f; if(S.over&&T.overFrame<0)T.overFrame=T.f;
      T.f=(T.f||0)+1; T.sEnd=S.s; T.hits=S.hits||0; return {hits:S.hits||0,over:!!S.over}; });
    if(st.over||st.hits>0){ shotAt=f; break; }
  }
  const fin=await pg.evaluate(()=>{ const S=window.__g.S,T=window.__T; return {hits:S.hits||0, over:!!S.over, minD:+T.minD.toFixed(2), sEnd:+T.sEnd.toFixed(1), tgtS:+T.tgtS.toFixed(1), x:+S.x.toFixed(2), spd:+S.speed.toFixed(1)}; });
  const png=`/downloads/leth-${wantLethal?'red':'plain'}-L${L}.png`;
  if(shotAt!==null) await pg.screenshot({path:png});
  return {case:`L${L} ${wantLethal?'red':'plain'}`, ...setup, ...fin, shotAt, png:shotAt!==null?png:null};
}
for(const want of [true,false]) for(const L of [1,2,3,4,5,6]) console.log(JSON.stringify(await run(L,want)));
console.log('ERRS',JSON.stringify(errs.slice(0,4)));
await b.close(); srv.close(); process.exit(0);
