import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5118, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,6000));
await pg.evaluate(()=>{ const g=window.__g; g.startRun(777,0); const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden'); });
const info=await pg.evaluate(()=>{ const g=window.__g,S=g.S; let n=0; while(S.s<5400 && n++<90000){ S.invul=999; g.upd(1/60); }
  if(window.__composer)window.__composer.render();else g.renderer.render(g.scene,g.camera);
  const cs=[]; for (const c of g.chunks()) if (c.rs) cs.push(c.rs);
  return {coinReflMeshes:cs.length, shadowVis:g.riderShadow.visible, shadowScale:g.riderShadow.scale.x, shadowOpacity:null}; });
console.log('INFO',JSON.stringify(info));
await pg.screenshot({path:'/downloads/oval-a.png'});
await pg.evaluate(()=>{ const g=window.__g; for (const c of g.chunks()) if (c.rs) c.rs.visible=false; if(window.__composer)window.__composer.render();else g.renderer.render(g.scene,g.camera); });
await pg.screenshot({path:'/downloads/oval-b.png'});
await b.close(); srv.close(); process.exit(0);
