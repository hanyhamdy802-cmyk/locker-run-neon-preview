import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5131, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
let errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,160)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,4000));
// menu: level select opens and closes
const menu=await pg.evaluate(()=>{ const btns=[...document.querySelectorAll('button')].filter(b=>/^\s*[1-6]\s*$/.test(b.textContent||'')); 
  const row=btns.map(b=>b.textContent.trim());
  if(btns[3]) btns[3].click();
  return {buttons:row}; });
await new Promise(r=>setTimeout(r,600));
const LVSTART=[0,1000,2500,5000,8000,12000];
const out=[];
for (let l=0;l<6;l++){
  const r=await pg.evaluate((l,start)=>{ const g=window.__g,S=g.S;
    const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';}
    const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
    g.startRun(777+l*13,start);
    let n=0, deaths=0, maxS=0;
    while(n++<3600){ S.invul=0; g.upd(1/60); if(S.over){deaths++; break;} if(S.s>maxS)maxS=S.s; }
    const res={lvl:l+1, start:start, s:+S.s.toFixed(0), maxS:+maxS.toFixed(0), over:!!S.over, deaths, coins:S.coins, lvlNow:S.level+1, speed:+S.speed.toFixed(1)};
    if(window.__composer)window.__composer.render();else g.renderer.render(g.scene,g.camera);
    return res; }, l, LVSTART[l]+2);
  out.push(r); console.log('LEVEL',JSON.stringify(r));
  await pg.screenshot({path:'/downloads/gate-L'+(l+1)+'.png'});
}
console.log('MENU',JSON.stringify(menu)); console.log('ERRORS',JSON.stringify(errs.slice(0,5)), 'count', errs.length);
await b.close(); srv.close(); process.exit(0);
