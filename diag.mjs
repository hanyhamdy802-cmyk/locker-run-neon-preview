import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5224, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,2000));
const out=await pg.evaluate(()=>{
  const g=window.__g; window.__startLevel(1); const S=g.S; S.paused=false; S.invul=99999; S.pu={shield:0,magnet:0,speed:0}; S.boostT=0;
  const seen=new Map(); for(let s=0;s<1600;s+=10){ g.advance(s); for(const e of g.entities()) if(e.type==='block'&&!e.lethal) seen.set(Math.round(e.s)+'|'+e.lane,e); }
  const all=[...seen.values()].sort((a,b)=>a.s-b.s);
  const tgt=all.find(e=>e.s>150); const startS=tgt.s-44;
  g.advance(startS); S.lane=tgt.lane; S.lx0=tgt.lane*2.4; S.lt=9; S.x=tgt.lane*2.4; S.y=0; S.vy=0; S.invul=0; S.hits=0; S.pu={shield:0,magnet:0,speed:0}; S.boostT=0;
  const trace=[];
  for(let f=0;f<260;f++){ S.pu={shield:0,magnet:0,speed:0}; S.boostT=0; g.upd(1/60);
    const live=g.entities().filter(x=>x.type==='block'&&Math.abs(x.s-S.s)<3);
    if(live.length) for(const e of live) trace.push({f, s:+S.s.toFixed(2), es:+e.s.toFixed(2), d:e.d, lane:e.lane, x:+S.x.toFixed(2), invul:+S.invul.toFixed(2), y:+S.y.toFixed(2), h:e.h, high:!!e.m.userData.high, leth:!!e.lethal, over:!!S.over, hits:S.hits||0});
    if(trace.length>14) break;
  }
  return {tgt:{s:tgt.s,lane:tgt.lane,d:tgt.d,h:tgt.h}, trace};
});
console.log(JSON.stringify(out,null,1));
await b.close(); srv.close(); process.exit(0);
