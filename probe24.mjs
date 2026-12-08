import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5234, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S;
  g.startRun(7); S.run=true; for(let i=0;i<600;i++){S.invul=1e9;g.upd(1/60);}
  const e=g.entities().find(x=>['block','wall'].includes(x.type)&&x.s>S.s+150&&x.s>200);
  const P=g.pts(); const j0=Math.floor((e.s-20)/2);
  const y0=P[j0].p.y;
  for(let j=j0-3;j<=j0+3;j++)P[j].p.addScaledVector(P[j].U,4);
  const y1=P[j0].p.y;
  const fake={type:e.type,lane:e.lane,s:e.s,h:e.h,d:e.d};
  return {y0:+y0.toFixed(2),y1:+y1.toFixed(2),raised:+(y1-y0).toFixed(2), real:g.sightOK(e), fake:g.sightOK(fake), lenAfter:P.length, e_s:+e.s.toFixed(1), idx:j0};});
console.log(JSON.stringify(r));
await b.close(); srv.close(); process.exit(0);
