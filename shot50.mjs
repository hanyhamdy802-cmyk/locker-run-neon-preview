import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5093, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const HIDE="const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');";
async function page(){ const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
  pg.on('pageerror',e=>console.log('ERR',String(e).slice(0,200)));
  await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'}); await pg.waitForFunction(()=>window.__g,{timeout:40000});
  await new Promise(r=>setTimeout(r,6000)); return pg; }
async function shoot(pg,name){ await pg.evaluate(()=>{ if(window.__composer){window.__composer.render();}else{window.__g.renderer.render(window.__g.scene,window.__g.camera);} }); await pg.screenshot({path:'/downloads/'+name}); }

// 1. coin proximity, clean world
{ const pg=await page();
  const st=await pg.evaluate((HIDE)=>{ const g=window.__g,S=g.S; g.startRun(777,0);
    for(let i=0;i<30;i++){ S.invul=999; g.upd(1/60); }
    let best=null; for(const c of g.chunks()){ if(!c.cs) continue; for(const e of c.cs){ if(!e.alive) continue; const d=e.s-S.s; if(d>2 && (!best||d<best.d)) best={d,s:e.s}; } }
    if(best){ g.advance(best.s-2.2); for(let i=0;i<3;i++){ S.invul=999; g.upd(1/60);} }
    eval(HIDE);
    // measure the nearest coin's on-screen height against the player's
    const c0=new window.__THREE.Vector3(), c1=new window.__THREE.Vector3();
    let px=null; for(const c of g.chunks()){ if(!c.cs) continue; for(const e of c.cs){ if(!e.alive) continue; const d=e.s-S.s; if(d>0.5 && (!px||d<px.d)) px={d,e}; } }
    let coinPx=null;
    if(px){ const R=.26; c0.copy(px.e.p); c0.project(g.camera); const a=c0.clone(); const b2=c0.clone();
      const s=new window.__THREE.Vector3(px.e.p.x,px.e.p.y+R,px.e.p.z).project(g.camera); const s2=new window.__THREE.Vector3(px.e.p.x,px.e.p.y-R,px.e.p.z).project(g.camera);
      coinPx=Math.abs((s.y-s2.y)/2)*844; }
    const p0=new window.__THREE.Vector3(g.player.position.x,g.player.position.y,g.player.position.z).project(g.camera);
    const p1=new window.__THREE.Vector3(g.player.position.x,g.player.position.y+1.75,g.player.position.z).project(g.camera);
    const playerPx=Math.abs((p0.y-p1.y))*844;
    return {s:+S.s.toFixed(1), v:+S.speed.toFixed(1), coinAhead:px?+px.d.toFixed(1):null, coinPx:coinPx?+coinPx.toFixed(1):null, playerPx:+playerPx.toFixed(1)}; },HIDE);
  await shoot(pg,'lr-neon-L50-coin.png'); console.log('coin',JSON.stringify(st)); await pg.close(); }

// 2. roof tubes on the sedan, 7 m ahead
{ const pg=await page();
  const st=await pg.evaluate((HIDE)=>{ const g=window.__g,S=g.S; g.startRun(777,0); for(let i=0;i<20;i++){ S.invul=999; g.upd(1/60);}
    const f=g.sample(S.s+7); const car=g.OB.make(0).m; car.position.copy(f.p); car.rotation.y=Math.atan2(-f.F.x,-f.F.z); g.scene.add(car);
    eval(HIDE); return {s:+S.s.toFixed(1)}; },HIDE);
  await shoot(pg,'lr-neon-L50-roof.png'); console.log('roof',JSON.stringify(st)); await pg.close(); }

// 3. at speed, L6 top, a car 20 m ahead in the left lane
{ const pg=await page();
  const st=await pg.evaluate((HIDE)=>{ const g=window.__g,S=g.S; g.startRun(777,0); g.advance(12100); for(let i=0;i<200;i++){ S.invul=999; g.upd(1/60);}
    const f=g.sample(S.s+20); const car=g.OB.make(0).m; car.position.copy(f.p).addScaledVector(f.R,-2.4); car.rotation.y=Math.atan2(-f.F.x,-f.F.z); g.scene.add(car);
    eval(HIDE); return {s:+S.s.toFixed(0), v:+S.speed.toFixed(1), lv:S.level+1}; },HIDE);
  await shoot(pg,'lr-neon-L50-speed.png'); console.log('speed',JSON.stringify(st)); await pg.close(); }
await b.close(); srv.close(); process.exit(0);
