import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5091, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,300)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:40000});
await new Promise(r=>setTimeout(r,6000));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S; const trace=[];
  g.startRun(777,0);
  const rec=(tag)=>{ trace.push({tag,t:+S.t.toFixed(2),s:+S.s.toFixed(1),v:+S.speed.toFixed(2),lv:S.level+1}); };
  rec('launch');
  let tTop=null;
  for(let i=1;i<=360;i++){ S.invul=999; g.upd(1/60); if(i%15===0) rec('L1'); if(tTop===null && S.speed>=20.2) tTop=+S.t.toFixed(2); }
  const l1={base:20.3,top:29,tTop, v:+S.speed.toFixed(2)};
  // wind the level up: last 30% of L1 is 700..1000 m
  g.advance(760); for(let i=0;i<10;i++){ S.invul=999; g.upd(1/60);} rec('L1-late');
  let v760=S.speed; const t0=S.t;
  for(let i=0;i<180;i++){ S.invul=999; g.upd(1/60);} rec('L1-late+3s');
  // L6
  g.advance(12100); for(let i=0;i<5;i++){ S.invul=999; g.upd(1/60);} rec('L6');
  const v6a=S.speed, t6=S.t; let t6top=null;
  for(let i=0;i<900;i++){ S.invul=999; g.upd(1/60); if(t6top===null && S.speed>=72.4) t6top=+(S.t-t6).toFixed(2); if(i%120===0) rec('L6-ramp'); }
  rec('L6-top');
  const cam={lookAhead:+Math.max(4,S.speed*.45).toFixed(1)};
  if(window.__composer){window.__composer.render();}else{g.renderer.render(g.scene,g.camera);}
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';}
  const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  return {l1,l6:{vStart:+v6a.toFixed(2),vEnd:+S.speed.toFixed(2),tToTop:t6top},cam, s:+S.s.toFixed(0), lv:S.level+1, hud:{m:document.getElementById('meters').textContent,spd:document.getElementById('spd').textContent,lvl:document.getElementById('lvl').textContent}, trace};
});
await pg.screenshot({path:'/downloads/lr-neon-L48-speed.png'});
console.log(JSON.stringify({out,errs},null,0));
await b.close(); srv.close(); process.exit(0);
