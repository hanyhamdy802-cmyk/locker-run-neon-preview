import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5133, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
let errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,160)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,4000));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S; const res={};
  const runOnce=(seed,to)=>{ g.startRun(seed,0); const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
    let n=0; while(S.s<to && n++<40000){ S.invul=999; g.upd(1/60); } S.invul=999;
    const ents=g.entities().filter(e=>e.type!=='coin').map(e=>e.type+':'+(e.kind||'')+':'+Math.round(e.s)+':'+e.lane).sort();
    return ents.slice(0,14); };
  res.runA=runOnce(10101,300);
  res.runB=runOnce(10101,300);
  res.same=JSON.stringify(res.runA)===JSON.stringify(res.runB);
  // coin lanes
  g.startRun(10101,0); let n=0; while(S.s<300 && n++<40000){ S.invul=999; g.upd(1/60);} 
  const coins=g.entities().filter(e=>e.type==='coin');
  res.coinLanes=[...new Set(coins.map(e=>e.lane))].sort();
  // yellow check near 229
  const near=coins.filter(e=>Math.abs(e.s-229)<40).map(e=>e.lane);
  res.coinLanesNear229=[...new Set(near)];
  // startLevel(2)
  const r2=window.__startLevel(2); res.startLevel2=r2;
  let m=0; while(S.s<r2.from+20 && m++<4000){ S.invul=999; g.upd(1/60);} S.invul=999;
  res.hudAfterStartLevel2={meters:document.getElementById('meters').textContent, lvl:document.getElementById('lvl').textContent, s:+S.s.toFixed(0)};
  if(window.__composer)window.__composer.render();else g.renderer.render(g.scene,g.camera);
  return res; });
console.log(JSON.stringify(out,null,1).slice(0,2500));
await pg.screenshot({path:'/downloads/verify-L2.png'});
console.log('ERRORS',errs.length, JSON.stringify(errs.slice(0,3)));
await b.close(); srv.close(); process.exit(0);
