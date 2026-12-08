import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5106, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:40000}); await new Promise(r=>setTimeout(r,6000));
const st=await pg.evaluate(()=>{ const g=window.__g,S=g.S; g.startRun(777,0); let n=0;
  // stop where a power-up is 2-3 m behind/passed like the bad frame
  while(S.s<3600 && n++<40000){ S.invul=999; g.upd(1/60); }
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  if(window.__composer){window.__composer.render();}else{g.renderer.render(g.scene,g.camera);}
  const pu=g.entities().filter(e=>e.type==='pu').map(e=>({d:+(e.s-S.s).toFixed(1), lane:e.lane, scale:+e.m.scale.x.toFixed(2)}));
  return {s:+S.s.toFixed(0), pu}; });
await pg.screenshot({path:'/downloads/lr-neon-PU.png'});
console.log(JSON.stringify(st));
await b.close(); srv.close(); process.exit(0);
