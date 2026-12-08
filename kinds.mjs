import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const PORT=4397, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.bin':'application/octet-stream'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--window-size=390,844']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,120)));
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction('window.__g && window.__g.startRun',{timeout:60000});
await pg.evaluate(()=>{ window.__kinds=[]; window.__g.startRun(777,80); window.__ka=setInterval(()=>{ const S=window.__g.S; if(S){ S.invul=999; S.pu.shield=0; } },60); });
await pg.waitForFunction('window.__g.S && window.__g.S.s >= 270',{timeout:70000});
const r=await pg.evaluate(()=>{
  const g=window.__g;

  const K=window.__kinds, out={};
  for(let lv=0;lv<6;lv++){ const band=K.filter(k=>k.lv===lv&&k.prog<0.2); const all=K.filter(k=>k.lv===lv);
    out['L'+(lv+1)]={earlyN:band.length, earlyTypes:[...new Set(band.map(k=>k.pat))], allTypes:[...new Set(all.map(k=>k.pat))].length}; }
  out.total=K.length; return out;
});
console.log(JSON.stringify({r,errs},null,0));
await b.close(); srv.close();
