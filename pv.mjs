import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const PORT=4407, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.bin':'application/octet-stream'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--window-size=390,844']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('http://localhost:'+PORT+'/preview.html',{waitUntil:'load'});
await pg.waitForFunction('window.__pv && window.__pv.ready === true',{timeout:60000}).catch(()=>{});
const info = await pg.evaluate(()=>({pv:window.__pv||null}));
await new Promise(r=>setTimeout(r,1400));
await pg.screenshot({path:'/downloads/pv-ride.png'});
await pg.evaluate(()=>window.__pv.setYaw(0.5)); await new Promise(r=>setTimeout(r,700)); await pg.screenshot({path:'/downloads/pv-back.png'});
await pg.evaluate(()=>window.__pv.setYaw(3.64)); await new Promise(r=>setTimeout(r,600));
for (const [k,f] of [['push','pv-push'],['ollie','pv-ollie'],['slide','pv-slide'],['crash','pv-crash']]) {
  await pg.evaluate(k=>window.__pv.setState(k),k); await new Promise(r=>setTimeout(r,k==='crash'?900:420));
  await pg.screenshot({path:'/downloads/'+f+'.png'});
}
console.log(JSON.stringify({info,errs}));
await b.close(); srv.close();
