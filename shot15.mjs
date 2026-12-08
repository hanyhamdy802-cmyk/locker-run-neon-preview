import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5225, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g;g.startRun(1,0);
  g.renderer.setSize(150,300,false);
  for(let i=0;i<70;i++){g.S.invul=999;g.S.pu.boostT=0;g.S.pu.shield=0;g.step(1/60);}
  g.renderer.setSize(390,844,false);
  g.S.invul=999;g.step(1/60);
  return {s:Math.round(g.S.s),lvl:g.S.level,ents:g.entities().filter(e=>!e.dead).length};});
console.log(JSON.stringify(r));
await new Promise(x=>setTimeout(x,3000));
await pg.screenshot({path:'/downloads/obstacle2-7dce991.png'});
await b.close(); srv.close(); process.exit(0);
