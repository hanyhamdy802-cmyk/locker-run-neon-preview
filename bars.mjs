import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=6000+Math.floor(Math.random()*90), ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const T0=Date.now(),log=m=>console.log(((Date.now()-T0)/1000).toFixed(1)+'s '+m);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:412,height:915,deviceScaleFactor:1,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g&&window.__avatar&&window.__avatar.ready,{timeout:120000}); log('ready');
for(const [lv,a,z] of [[5,8000,11500],[3,2500,5200],[2,1000,2700]]){
  const r=await pg.evaluate((lv,a,z)=>{
    window.__startLevel(lv); window.__g.S.over=false; window.__g.S.run=true; window.__g.collect(true);
    for(let s=a;s<z;s+=8) window.__g.advance(s);
    const bars=[...new Set(window.__g.collect(false).filter(e=>e.type==='bar').map(e=>Math.round(e.s)))].sort((x,y)=>x-y);
    const g=[]; for(let i=1;i<bars.length;i++) g.push(+(bars[i]-bars[i-1]).toFixed(1));
    return {lv,bars,minGap:g.length?Math.min(...g):null,gaps:g.slice(0,10),rule:+(window.__barGap||0).toFixed(1),drop:(window.__g.gateStats.barGapDrop||0)};
  },lv,a,z);
  console.log('L'+r.lv+' count='+r.bars.length+' minGap='+r.minGap+' rule='+r.rule+' dropped='+r.drop+' gaps='+r.gaps.join(','));
}
await b.close(); srv.close(); process.exit(0);
