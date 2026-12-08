import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5155, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3000));
const log=await pg.evaluate(()=>{ const g=window.__g,S=g.S; window.__startLevel(1);
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';}
  const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  const H=document.getElementById('hud'); const out=[]; let last='';
  let n=0; while(S.s<900 && n++<60000){ S.invul=999; g.upd(1/60);
    if(Math.floor(S.s)%10===0){ const st=H.className+'|'+(H.style.opacity||'-')+'|'+(H.style.display||'-')+'|vis='+getComputedStyle(H).visibility+'|banner='+(bn?bn.className:'-')+'|camFade='+(S.camFade||0).toFixed(2);
      if(st!==last){ out.push({s:+S.s.toFixed(0), st}); last=st; } } }
  return out.slice(0,40); });
console.log(JSON.stringify(log,null,0).slice(0,2200));
await b.close(); srv.close(); process.exit(0);
