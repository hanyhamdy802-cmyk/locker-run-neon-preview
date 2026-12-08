import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=6600+Math.floor(Math.random()*90), ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:412,height:915,deviceScaleFactor:1});
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g&&window.__avatar&&window.__avatar.ready,{timeout:120000});
const r=await pg.evaluate(()=>{ window.__startLevel(3); const seen=new Map();
  for(let s=2500;s<5200;s+=8){ window.__g.advance(s); for(const e of window.__g.entities()) if(e.type==='bar') seen.set(Math.round(e.s),1); }
  const live=[...seen.keys()].sort((a,b)=>a-b);
  const gaps=[]; for(let i=1;i<live.length;i++) gaps.push([live[i-1],live[i],live[i]-live[i-1]]);
  gaps.sort((a,b)=>a[2]-b[2]);
  const log=(window.__barLog||[]).filter(x=>x.s>3150&&x.s<3400);
  return {liveBars:live.length, worst:gaps.slice(0,4), rule:window.__barGap, log:log.slice(0,40)};
});
console.log(JSON.stringify(r,null,1).slice(0,2600));
await b.close(); srv.close(); process.exit(0);
