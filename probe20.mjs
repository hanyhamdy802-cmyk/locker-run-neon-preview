import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5230, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
await pg.goto('http://localhost:'+PORT+'/?nodeath=1&test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g;g.startRun(1,0);
  let stops=0,minRun=true;
  for(let i=0;i<7200;i++){ g.upd(1/60); if(!g.S.run||g.S.over){stops++;minRun=false;} }
  return {s:Math.round(g.S.s),level:g.S.level,stops,run:g.S.run,over:g.S.over,coins:g.S.coins,invul:+g.S.invul.toFixed(2)};});
console.log(JSON.stringify(r));
await b.close(); srv.close(); process.exit(0);
