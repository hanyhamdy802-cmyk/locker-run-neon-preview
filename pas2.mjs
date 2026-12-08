import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5209, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3000));
const out=await pg.evaluate(()=>{
  const g=window.__g, res=[]; const LVSTART=[0,1000,2500,5000,8000,12000];
  for (let i=0;i<6;i++){
    window.__startLevel(i+1);
    const S=g.S; S.invul=0; S.pu.shield=0; S.boostT=0; S.paused=false;
    const s0=S.s; let n=0, hitLog=[];
    let lastHits=0;
    while(!S.over && n++<60000){ g.upd(1/60); if((S.hits||0)!==lastHits){ lastHits=S.hits||0; hitLog.push({at:+(S.s-s0).toFixed(0), hits:lastHits}); } }
    res.push({level:i+1, survived:+(S.s-s0).toFixed(0), over:S.over, hits:S.hits||0, hitLog});
  }
  return res;
});
console.log(JSON.stringify(out));
await b.close(); srv.close(); process.exit(0);
