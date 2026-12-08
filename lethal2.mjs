import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5221, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,2500));

// A) the rule, measured over the whole generated world: every lethal entity is a red-outlined car, every red car is lethal
const audit=await pg.evaluate(()=>{
  const g=window.__g, res={};
  const isRedCar=e=>{ let r=false; if(e.m&&e.m.traverse) e.m.traverse(o=>{ const c=o.material&&o.material.color; if(c&&Math.abs(c.r-.98)<.03&&Math.abs(c.g-.12)<.03&&Math.abs(c.b-.07)<.03) r=true; }); return r; };
  for(const L of [1,2,3,4,5,6]){
    window.__startLevel(L); g.S.invul=99999; const seen=new Map();
    for(let s=0;s<2000;s+=20){ g.advance(s); for(const e of g.entities()) if(e.type==='block') seen.set(Math.round(e.s)+'|'+e.lane,e); }
    let blocks=0, red=0, leth=0, redLeth=0, redNotLeth=0, lethNotRed=0;
    for(const e of seen.values()){ blocks++; const R=isRedCar(e), Lt=!!e.lethal; if(R)red++; if(Lt)leth++; if(R&&Lt)redLeth++; if(R&&!Lt)redNotLeth++; if(Lt&&!R)lethNotRed++; }
    res['L'+L]={blocks,redCars:red,lethal:leth,redAndLethal:redLeth,redButNotLethal:redNotLeth,lethalButNotRed:lethNotRed,share:(red/blocks*100).toFixed(0)+'%'};
  }
  return res;
});
console.log('AUDIT',JSON.stringify(audit));

// B) contact proof: drive the run into a red car (must die) and into an ordinary car (must lose exactly one heart)
async function run(L, wantLethal){
  await pg.evaluate((L,want)=>{
    const g=window.__g; window.__startLevel(L); const S=g.S; S.paused=false; S.invul=99999; S.hits=0; S.over=false;
    const seen=new Map();
    for(let s=0;s<1400;s+=10){ g.advance(s); for(const e of g.entities()) if(e.type==='block') seen.set(Math.round(e.s)+'|'+e.lane,e); }
    const all=[...seen.values()].sort((a,b)=>a.s-b.s);
    let tgt=null;
    for(const e of all){ if(e.s<120) continue; if(!!e.lethal!==!!want) continue;
      const sameLane=all.some(o=>o!==e&&o.lane===e.lane&&o.s>e.s-46&&o.s<e.s-1); if(sameLane) continue; // clean approach
      if(all.some(o=>o.lane===e.lane&&o.s>e.s-46&&o.s<e.s&&o.type!=='block')) continue;
      tgt=e; break; }
    if(!tgt) return {err:'no target'};
    const startS=tgt.s-44; g.advance(startS); S.x=tgt.lane*2.4; S.speed=g.speedAt(startS); S.invul=0; S.hits=0; S.over=false; S.overT=0;
    window.__T={tgt:{s:tgt.s,lane:tgt.lane,lethal:!!tgt.lethal}, startS, hitAt:-1, overAt:-1, frames:0}; return window.__T;
  }, L, wantLethal);
  const info=await pg.evaluate(()=>window.__T);
  if(info.err) return info;
  let shot=null;
  for(let f=0;f<200;f++){
    const st=await pg.evaluate(()=>{ const g=window.__g,S=g.S; const h0=S.hits||0; g.upd(1/60); window.__T.frames++;
      return {hits:S.hits||0, over:!!S.over, s:S.s}; });
    if(st.hits>0&&info.hitAt<0){ info.hitAt=f; shot=f; }
    if(st.over&&info.overAt<0){ info.overAt=f; shot=f; break; }
    if(info.hitAt>=0 && !wantLethal) { shot=f; break; }
  }
  if(shot!==null) await pg.screenshot({path:`/downloads/leth-${wantLethal?'red':'plain'}-L${L}.png`});
  const fin=await pg.evaluate(()=>({hits:window.__g.S.hits||0, over:!!window.__g.S.over}));
  return {...info, ...fin, shotAt:shot, png: shot!==null?`/downloads/leth-${wantLethal?'red':'plain'}-L${L}.png`:null};
}
const rows=[];
for(const L of [1,2,3,4,5,6]) rows.push({case:`L${L} red car`, ...await run(L,true)});
for(const L of [1,2,3,4,5,6]) rows.push({case:`L${L} ordinary car`, ...await run(L,false)});
for(const r of rows) console.log(JSON.stringify(r));
console.log('ERRS',JSON.stringify(errs.slice(0,4)));
await b.close(); srv.close(); process.exit(0);
