import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5175, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3000));
const out=await pg.evaluate(()=>{ const g=window.__g,S=g.S; window.__startLevel(1);
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';}
  const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  const H=document.getElementById('hits'); const log=[]; let last='';
  let n=0; while(!S.over && n++<40000){ g.upd(1/60); const st=(S.hits||0)+'|'+(S.over?1:0)+'|'+(H?H.textContent:'-');
    if(st!==last){ log.push({s:+S.s.toFixed(0), hits:S.hits||0, over:!!S.over, hud:H?H.textContent:''}); last=st; } }
  // now force hits=3 while alive and see whether the run continues
  window.__startLevel(1); let m=0; while(S.s<120 && m++<20000){ S.invul=999; g.upd(1/60); }
  S.hits=3; S.invul=0; for(let k=0;k<120;k++) g.upd(1/60);
  const after={hits:S.hits, over:!!S.over, hud:H?H.textContent:'', s:+S.s.toFixed(0)};
  return {log, after}; });
console.log(JSON.stringify(out).slice(0,900));
await b.close(); srv.close(); process.exit(0);
