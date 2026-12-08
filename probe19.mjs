import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5229, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
async function run(qs){
  const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
  await pg.goto('http://localhost:'+PORT+'/'+qs,{waitUntil:'load'});
  await pg.waitForFunction(()=>window.__g,{timeout:60000});
  const r=await pg.evaluate(()=>{const g=window.__g;g.startRun(1,0);
    // find the first block in the live chunks and drive the rider straight into it in its lane
    let tgt=null; for(const c of g.chunksRef()) for(const e of c.ents){ if(!e.dead && e.type==='block' && e.s>30 && (!tgt||e.s<tgt.s)) tgt={s:e.s,lane:e.lane,h:e.h}; }
    g.S.lane=tgt.lane; g.S.x=tgt.lane*2.4; g.S.s=tgt.s-12; g.advance(tgt.s-12);
    for(let i=0;i<180;i++){ g.S.lane=tgt.lane; g.S.x=tgt.lane*2.4; g.S.y=0; g.S.vy=0; g.upd(1/60); if(g.S.over) break; }
    return {tgt, over:g.S.over, run:g.S.run, s:+g.S.s.toFixed(1), coins:g.S.coins, invul:+g.S.invul.toFixed(2)};});
  await pg.close(); return r;
}
console.log('NODEATH  ', JSON.stringify(await run('?nodeath=1&test=1')));
console.log('NORMAL   ', JSON.stringify(await run('?test=1')));
await b.close(); srv.close(); process.exit(0);
