import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5223, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
const tot={chunks:0,coins:0,coinViol:0,groups:0,viol:0,cases:[],coinCases:[],dupEnts:0,entCount:0};
for(let seed=1;seed<=5;seed++){
  const r=await pg.evaluate((seed)=>{const g=window.__g;g.startRun(seed,0);
    for(let s=0;s<9000;s+=100) g.advance(s);
    let coins=0,coinViol=0,groups=0,viol=0;const cases=[],coinCases=[];const seen=new Set();let dup=0,ents=0;
    for(const c of g.chunksRef()){ const list=c.ents.filter(e=>!e.dead).map(e=>({type:e.type,lane:e.lane,s:e.s,d:e.d,h:e.h,y:e.y,slide:e.slide}));
      for(const e of list){ents++;const k=e.type+'|'+e.lane+'|'+e.s.toFixed(2);if(seen.has(k))dup++;else seen.add(k);}
      const v=g.validateList(list);coins+=v.coins;coinViol+=v.coinViolations;groups+=v.obstacleGroups;viol+=v.violations;
      for(const x of v.first) if(cases.length<6) cases.push(x); for(const x of v.coinFirst) if(coinCases.length<6) coinCases.push(x); }
    return {chunks:g.chunksRef().length,coins,coinViol,groups,viol,cases,coinCases,dupEnts:dup,entCount:ents};}, seed);
  tot.chunks+=r.chunks;tot.coins+=r.coins;tot.coinViol+=r.coinViol;tot.groups+=r.groups;tot.viol+=r.viol;tot.dupEnts+=r.dupEnts;tot.entCount+=r.entCount;
  for(const c of r.cases) if(tot.cases.length<6) tot.cases.push({seed,...c});
  for(const c of r.coinCases) if(tot.coinCases.length<6) tot.coinCases.push({seed,...c});
}
console.log(JSON.stringify(tot).slice(0,1200));
await b.close(); srv.close(); process.exit(0);
