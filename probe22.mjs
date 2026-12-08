import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5232, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S;
  g.startRun(7); S.run=true; for(let i=0;i<600;i++){S.invul=1e9;g.upd(1/60);}
  const e=g.entities().find(x=>['block','wall'].includes(x.type)&&x.s>S.s+150&&x.s>200);
  const P=g.pts(); const trackLen=P.length*2;
  const before=g.sightOK(e);
  const j0=Math.floor((e.s-20)/2), saved=[];
  for(let j=j0-3;j<=j0+3;j++){saved.push(P[j].p.clone());P[j].p.addScaledVector(P[j].U,4);}
  const during=g.sightOK(e);
  for(let j=j0-3,k=0;j<=j0+3;j++,k++)P[j].p.copy(saved[k]);
  let big=[]; for(let j=j0-20;j<=j0+20;j++){big.push(P[j].p.clone());P[j].p.addScaledVector(P[j].U,20);}
  const during2=g.sightOK(e);
  for(let j=j0-20,k=0;j<=j0+20;j++,k++)P[j].p.copy(big[k]);
  const same=g.pts()===P; return {same,S_s:+S.s.toFixed(1), e_s:+e.s.toFixed(1), type:e.type, lane:e.lane, trackLen, ptsLen:P.length, before, during, during2, j0};});
console.log(JSON.stringify(r));
await b.close(); srv.close(); process.exit(0);
