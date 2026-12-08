import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5226, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
const A=+(process.argv[2]||1), B=+(process.argv[3]||10);
const tot={seeds:[],chunks:0,coins:0,coinViol:0,groups:0,viol:0,cases:[],coinCases:[]};
for(let seed=A;seed<=B;seed++){
  const r=await pg.evaluate((seed)=>{const g=window.__g;g.startRun(seed,0);
    const byCi=new Map();
    for(let s=0;s<9000;s+=40){ g.advance(s); for(const c of g.chunksRef()) byCi.set(c.ci, c.ents); }
    const order=[...byCi.keys()].sort((a,b)=>a-b); const list=[];
    for(const ci of order) for(const e of byCi.get(ci)) if(!e.dead) list.push({type:e.type,lane:e.lane,s:e.s,d:e.d,h:e.h,y:e.y,slide:e.slide});
    const v=g.validateList(list); return {chunks:order.length,coins:v.coins,coinViol:v.coinViolations,groups:v.obstacleGroups,viol:v.violations,first:v.first,coinFirst:v.coinFirst,ents:list.length};}, seed);
  tot.seeds.push(seed); tot.chunks+=r.chunks; tot.coins+=r.coins; tot.coinViol+=r.coinViol; tot.groups+=r.groups; tot.viol+=r.viol;
  for(const c of (r.first||[])) tot.cases.push({seed,...c}); for(const c of (r.coinFirst||[])) tot.coinCases.push({seed,...c});
}
console.log(JSON.stringify(tot).slice(0,1200));
await b.close(); srv.close(); process.exit(0);
