import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=6100+Math.floor(Math.random()*90), ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const [lvA,distA,outA,DPRA]=process.argv.slice(2); const lv=+lvA,dist=+distA,out=outA,DPR=+(DPRA||1);
const T0=Date.now(),log=m=>console.log(((Date.now()-T0)/1000).toFixed(1)+'s '+m);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:412,height:915,deviceScaleFactor:DPR,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g&&window.__avatar&&window.__avatar.ready,{timeout:150000}); log('ready');
const st=await pg.evaluate(async (lv,dist)=>{
  window.__startLevel(lv);
  await new Promise(res=>{ const t0=performance.now(); const t=setInterval(()=>{ if(window.__g.S.s>=dist||window.__g.S.over||performance.now()-t0>30000){clearInterval(t);res();} },60); });
  return {s:+window.__g.S.s.toFixed(1),spd:+window.__g.S.speed.toFixed(1),rate:+(window.__runRate||0).toFixed(2),loop:window.__loopFrames,comp:window.__composerFrames};
},lv,dist);
log('at '+JSON.stringify(st));
await pg.screenshot({path:out}); log('shot '+out);
await b.close(); srv.close(); process.exit(0);
