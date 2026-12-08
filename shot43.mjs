import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5098, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:40000});
await new Promise(r=>setTimeout(r,6000));
const st=await pg.evaluate(()=>{
  const g=window.__g,S=g.S;
  g.startRun(777,0);
  let n=0; while(S.s<60 && n++<3000){ S.invul=999; g.step(0.2); }
  let hit=null;
  { const bs=g.chunks().flatMap(c=>c.ents).filter(e=>e.type==='block' && e.s>S.s+15).sort((a,b)=>a.s-b.s);
    if(bs.length){ hit={s:+bs[0].s.toFixed(1), lane:bs[0].lane, h:bs[0].h, d:bs[0].d}; S.s = bs[0].s - 12; } }
  for(let i=0;i<4;i++){ S.invul=999; g.upd(1/60); }
  if(window.__composer){ window.__composer.render(); } else { g.renderer.render(g.scene,g.camera); }
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';}
  const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  return {hit, mats:window.__avatarMats, s:+S.s.toFixed(1),speed:+(S.speed||0).toFixed(2),coins:S.coins,
    hud:{m:document.getElementById('meters').textContent,spd:document.getElementById('spd').textContent,score:document.getElementById('dist').textContent}};
});
await pg.screenshot({path:'/downloads/lr-neon-L43.png'});
console.log(JSON.stringify({st,errs}));
await b.close(); srv.close(); process.exit(0);
