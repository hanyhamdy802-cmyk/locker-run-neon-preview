import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5235, ROOT=path.resolve('dist');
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
  for(let j=j0-3;j<=j0+3;j++)P[j].p.addScaledVector(P[j].U,4);
  window.__sightTraceOn=1;
  const res=g.sightOK(e);
  window.__sightTraceOn=0;
  const tr=window.__sightTrace;
  return {res, sc:tr.sc, D:tr.D, j0:tr.j0, j1:tr.j1, ptsLen:tr.ptsLen, n:tr.dots.length,
    band: tr.dots.filter(d=>d.s>=390&&d.s<=410), minDot:Math.min(...tr.dots.map(d=>d.dot))};});
console.log(JSON.stringify(r).slice(0,1200));
await b.close(); srv.close(); process.exit(0);
