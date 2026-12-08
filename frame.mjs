import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=6000+Math.floor(Math.random()*90), ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const [lvA,distA,outA,dprA]=process.argv.slice(2); const lv=+lvA,dist=+distA,out=outA,DPR=+(dprA||1);
const T0=Date.now(),log=m=>console.log(((Date.now()-T0)/1000).toFixed(1)+'s '+m);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:412,height:915,deviceScaleFactor:DPR,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g&&window.__avatar&&window.__avatar.ready,{timeout:150000}); log('ready');
await pg.evaluate((n,d)=>{ window.__startLevel(n); },lv,dist);
for(let i=0;i<200;i++){ const s=await pg.evaluate(()=>window.__g.S.s); if(s>=dist) break; await new Promise(r=>setTimeout(r,80)); }
const info=await pg.evaluate(()=>{ window.__frame(); return {durl:window.__g.renderer.domElement.toDataURL('image/jpeg',0.82), s:+window.__g.S.s.toFixed(1), spd:+window.__g.S.speed.toFixed(1), rate:+(window.__runRate||0).toFixed(2)}; });
fs.writeFileSync(out, Buffer.from(info.durl.split(',')[1],'base64')); log('wrote '+out+' s='+info.s+' spd='+info.spd+' rate='+info.rate);
await b.close(); srv.close(); process.exit(0);
