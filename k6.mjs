import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const PORT=4610, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:240,height:460});
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction('window.__g && window.__g.startRun',{timeout:60000});
await pg.evaluate(()=>{ window.__kinds=[]; window.__g.startRun(777,12010); setInterval(()=>{const S=window.__g.S; S.invul=999; S.pu.shield=0; S.over=false;},20); });
let ok=true; try{ await pg.waitForFunction('window.__g.S.s>=12700',{timeout:90000}); }catch(e){ok=false;}
const r=await pg.evaluate(()=>({s:window.__g.S.s,k:window.__kinds.filter(k=>k.lv===5&&k.prog<.2).map(k=>k.pat+'@'+k.prog), n:window.__kinds.length}));
console.log(JSON.stringify({ok,r}));
await b.close(); srv.close(); process.exit(0);
