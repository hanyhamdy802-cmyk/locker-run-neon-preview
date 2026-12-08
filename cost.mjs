import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5151, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3500));
for (const [lv,dist] of [[1,162],[1,300],[1,600],[6,150]]) {
  const out=await pg.evaluate(async (lv,dist)=>{ const g=window.__g,S=g.S; window.__startLevel(lv);
    const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';}
    const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
    const from=S.s; let n=0; while(S.s < from+dist && n++<40000){ S.invul=999; g.upd(1/60); } S.invul=999;
    S.paused=true; const r=g.renderer; r.info.autoReset=false; r.info.reset();
    if(window.__composer)window.__composer.render();else r.render(g.scene,g.camera);
    const o={lv,s:+S.s.toFixed(0),calls:r.info.render.calls,tris:r.info.render.triangles}; r.info.autoReset=true; return o; }, lv, dist);
  await pg.screenshot({path:'/downloads/cost-L'+lv+'-'+out.s+'.png'});
  console.log(JSON.stringify(out));
}
await b.close(); srv.close(); process.exit(0);
