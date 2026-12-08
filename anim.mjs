import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5260, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:90000});
await new Promise(r=>setTimeout(r,1200));
await pg.evaluate(()=>{ document.getElementById('go').click(); });
await new Promise(r=>setTimeout(r,2500));
await pg.evaluate(()=>{ window.__force=null; setInterval(()=>{ if(window.__force!=null) window.__g.S.speed=window.__force; },8); });
const rows=[];
for(const v of [10,30,50,70]){
  await pg.evaluate(v=>{ window.__force=v; }, v);
  await new Promise(r=>setTimeout(r,1400));
  const a=await pg.evaluate(()=>({t:window.__runMode.mixer.time, rate:window.__runRate, spd:window.__g.S.speed}));
  await new Promise(r=>setTimeout(r,700));
  const b2=await pg.evaluate(()=>({t:window.__runMode.mixer.time, rate:window.__runRate, spd:window.__g.S.speed}));
  const dt=0.7, animRate=(b2.t-a.t)/dt;
  await pg.screenshot({path:`/downloads/anim-${v}.png`});
  rows.push({speed:v, mixerTimeDelta:+(b2.t-a.t).toFixed(3), measuredRatePerSec:+animRate.toFixed(3), driverRate:+b2.rate.toFixed(3), spdNow:+b2.spd.toFixed(1)});
}
for(const r of rows) console.log('ANIM',JSON.stringify(r));
const comp=await pg.evaluate(()=>({loop:window.__loopFrames,composer:window.__composerFrames,clip:window.__runMode&&window.__runMode.clip}));
console.log('COMPOSER',JSON.stringify(comp));
await b.close(); srv.close(); process.exit(0);
