import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5117, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
pg.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,200)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,6000));
await pg.evaluate(()=>{ const g=window.__g; g.startRun(777,0); const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden'); });
const st=await pg.evaluate(()=>{ const g=window.__g,S=g.S; let n=0; while(S.s<5400 && n++<90000){ S.invul=999; g.upd(1/60); }
  if(window.__composer)window.__composer.render();else g.renderer.render(g.scene,g.camera);
  return {s:+S.s.toFixed(0),v:+S.speed.toFixed(1),lvl:S.level+1}; });
await pg.screenshot({path:'/downloads/char-L4.png'}); console.log('L4',JSON.stringify(st));
await pg.evaluate(()=>{ const g=window.__g,S=g.S; S.slide=0; S.slideCd=0; S.y=0; window.dispatchEvent(new KeyboardEvent('keydown',{key:'s'})); for(let i=0;i<12;i++) g.upd(1/60);
  if(window.__composer)window.__composer.render();else g.renderer.render(g.scene,g.camera); });
await pg.screenshot({path:'/downloads/char-L4-slide.png'});
await b.close(); srv.close(); process.exit(0);
