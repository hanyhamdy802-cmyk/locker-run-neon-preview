import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5207, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3000));
const out=await pg.evaluate(()=>{
  const g=window.__g, res=[];
  const TOP=[29.0,35.5,43.0,51.5,62.0,72.5];
  for (let i=0;i<6;i++){
    window.__startLevel(i+1);
    const S=g.S; S.invul=999; S.paused=false;
    const samples=[]; let t=0, hitT=null, startSpeed=S.speed, startS=S.s;
    for (let k=0;k<600;k++){ g.upd(1/60); t+=1/60; if (k%6===0) samples.push([+t.toFixed(2), +S.speed.toFixed(2)]); if (hitT===null && S.speed>=TOP[i]*0.995) { hitT=+t.toFixed(2); } if (hitT!==null && t>hitT+0.4) break; }
    res.push({level:i+1, startSpeed:+startSpeed.toFixed(1), top:TOP[i], timeToTop:hitT, distToTop: hitT!==null? +(S.s-startS).toFixed(0):null, samples:samples.slice(0,10)});
  }
  return res;
});
console.log(JSON.stringify(out,null,1));
await b.close(); srv.close(); process.exit(0);
