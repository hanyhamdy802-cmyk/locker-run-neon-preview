import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5141, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
let errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,160)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,4000));
const out=await pg.evaluate(()=>{ const g=window.__g,S=g.S; g.startRun(10101,0);
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  const log=[]; let last=0, n=0;
  while(n++<20000){ S.invul=Math.max(0,S.invul); g.upd(1/60);
    if((S.hits||0)!==last){ last=S.hits||0; log.push({hits:last, at:+S.s.toFixed(0), over:!!S.over, hud:document.getElementById('hits').textContent}); }
    if(S.over) break; }
  if(window.__composer)window.__composer.render();else g.renderer.render(g.scene,g.camera);
  return {log, over:!!S.over, at:+S.s.toFixed(0), hudNow:document.getElementById('hits').textContent}; });
console.log(JSON.stringify(out));
await pg.screenshot({path:'/downloads/hits.png'});
console.log('ERRORS',errs.length,JSON.stringify(errs.slice(0,2)));
await b.close(); srv.close(); process.exit(0);
