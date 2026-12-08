import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5105, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:40000}); await new Promise(r=>setTimeout(r,6000));
const out=await pg.evaluate(()=>{ const g=window.__g,S=g.S,T=window.__THREE; g.startRun(777,0); let n=0; while(S.s<3600 && n++<40000){ S.invul=999; g.upd(1/60); }
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  g.renderer.render(g.scene,g.camera);
  const near=[]; for(const e of g.entities()){ const d=e.s-S.s; if(d>-8 && d<40){ const m=e.m; if(!m) continue; const v=new T.Vector3(); m.getWorldPosition(v); const pr=v.clone().project(g.camera);
    near.push({type:e.type, d:+d.toFixed(1), lane:e.lane, sx:Math.round((pr.x*.5+.5)*390), sy:Math.round((-pr.y*.5+.5)*844)}); } }
  return {s:+S.s.toFixed(0), near};
});
console.log(JSON.stringify(out));
await b.close(); srv.close(); process.exit(0);
