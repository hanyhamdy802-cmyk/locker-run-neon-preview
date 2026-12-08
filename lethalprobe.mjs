import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=6400+Math.floor(Math.random()*90), ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:412,height:915,deviceScaleFactor:1});
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g&&window.__avatar&&window.__avatar.ready,{timeout:120000});
const r=await pg.evaluate(()=>{ window.__startLevel(1);
  const seen=new Map();
  for(let s=460;s<780;s+=4){ window.__g.advance(s); for(const e of window.__g.entities()) if(e.type!=='coin'&&e.type!=='pu') seen.set(e.type+'|'+Math.round(e.s)+'|'+e.lane, {t:e.type,s:Math.round(e.s),lethal:!!e.lethal}); }
  const all=[...seen.values()].sort((a,b)=>a.s-b.s);
  return {near500:all.filter(o=>o.s>470&&o.s<520), near743:all.filter(o=>o.s>700&&o.s<760), lethalCount:all.filter(o=>o.lethal).length, cleared:(window.__g.gateStats.lethalCleared||0)};
});
console.log(JSON.stringify(r));
await b.close(); srv.close(); process.exit(0);
