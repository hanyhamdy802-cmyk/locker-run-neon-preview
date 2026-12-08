import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=6700+Math.floor(Math.random()*90), ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:412,height:915,deviceScaleFactor:1});
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g&&window.__avatar&&window.__avatar.ready,{timeout:120000});
for(const [lv,a,z] of [[3,2500,5200],[5,8000,11500],[2,1000,2700]]){
  const r=await pg.evaluate((lv,a,z)=>{ window.__startLevel(lv); const seen=new Map();
    for(let s=a;s<z;s+=8){ window.__g.advance(s); for(const e of window.__g.entities()) if(e.type==='bar') seen.set(Math.round(e.s),1); }
    const live=[...seen.keys()].sort((x,y)=>x-y); const gaps=[]; for(let i=1;i<live.length;i++) gaps.push(live[i]-live[i-1]);
    return {lv,bars:live.length,min:gaps.length?Math.min(...gaps):null,dropped:(window.__g.gateStats.barGapDrop||0)};
  },lv,a,z);
  console.log('L'+r.lv+' bars='+r.bars+' minGap='+r.min+' dropped='+r.dropped);
}
await b.close(); srv.close(); process.exit(0);
