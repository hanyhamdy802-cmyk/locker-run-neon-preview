import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=6600+Math.floor(Math.random()*90), ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:412,height:915,deviceScaleFactor:1,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g&&window.__avatar&&window.__avatar.ready,{timeout:150000});
const out=await pg.evaluate(()=>{ const g=window.__g; const keys=Object.keys(g);
  let tk=null; for(const k of keys){ const v=g[k]; if(Array.isArray(v)&&v.length>50&&v[0]&&typeof v[0]==='object'&&('tunnel' in v[0]||'kind' in v[0])) tk=k; }
  const arr=tk?g[tk]:null; const tuns=[]; if(arr) for(let i=0;i<arr.length;i++) if(arr[i]&&arr[i].tunnel) tuns.push({i, s:+(arr[i].s||0).toFixed(0), kind:arr[i].kind});
  return {keys, tk, len:arr?arr.length:0, tunnels:tuns.slice(0,12), total:tuns.length};
});
console.log(JSON.stringify(out).slice(0,1500));
await b.close(); srv.close(); process.exit(0);
