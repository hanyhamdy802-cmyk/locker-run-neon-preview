import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5092, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,300)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:40000});
await new Promise(r=>setTimeout(r,6000));
const clean=()=>{const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');};
const shoot=async(name)=>{ await pg.evaluate(()=>{ if(window.__composer){window.__composer.render();}else{window.__g.renderer.render(window.__g.scene,window.__g.camera);} }); await pg.screenshot({path:'/downloads/'+name}); };
const log=[];

// A) four car variants placed in a row 10..19 m ahead, one per lane offset
log.push(await pg.evaluate(()=>{ const g=window.__g,S=g.S; g.startRun(777,0);
  for(let i=0;i<20;i++){ S.invul=999; g.upd(1/60); }
  const V=[[2,-.85],[3,0],[4,.85],[5,-.45]];
  V.forEach(([v,off],i)=>{ const dist=11+i*2.6, f=g.sample(S.s+dist); const car=g.OB.make(v).m;
    car.position.copy(f.p).addScaledVector(f.R, off*2.4); car.rotation.y=Math.atan2(-f.F.x,-f.F.z); g.scene.add(car); });
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden'); return {tag:'variants', s:+S.s.toFixed(1), v:+S.speed.toFixed(1)}; }));
await shoot('lr-neon-L49-variants.png');

// B) roof tubes: one sedan 7 m ahead, seen from behind and above
log.push(await pg.evaluate(()=>{ const g=window.__g,S=g.S; const f=g.sample(S.s+7); const car=g.OB.make(0).m;
  car.position.copy(f.p); car.rotation.y=Math.atan2(-f.F.x,-f.F.z); g.scene.add(car); const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  return {tag:'roof', s:+S.s.toFixed(1)}; }));
await shoot('lr-neon-L49-roof.png');

// C) coin proximity: put the nearest coin 2.2 m ahead of the player
log.push(await pg.evaluate(()=>{ const g=window.__g,S=g.S;
  let best=null; for(const c of g.chunks()){ if(!c.cs) continue; for(const e of c.cs){ if(!e.alive) continue; const d=e.s-S.s; if(d>2 && (!best||d<best.d)) best={d,s:e.s}; } }
  if(best){ g.advance(best.s-2.2); for(let i=0;i<3;i++){ S.invul=999; g.upd(1/60);} }
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden'); return {tag:'coin', found:!!best, coinAhead:best?+best.d.toFixed(1):null, s:+S.s.toFixed(1)}; }));
await shoot('lr-neon-L49-coin.png');

// D) at speed in L6: top speed, nearest car ahead placed at 22 m
log.push(await pg.evaluate(()=>{ const g=window.__g,S=g.S; g.advance(12100);
  for(let i=0;i<180;i++){ S.invul=999; g.upd(1/60); }
  const f=g.sample(S.s+24); const car=g.OB.make(0).m; car.position.copy(f.p).addScaledVector(f.R,-2.4); car.rotation.y=Math.atan2(-f.F.x,-f.F.z); g.scene.add(car);
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden'); return {tag:'speed', s:+S.s.toFixed(0), v:+S.speed.toFixed(1), lv:S.level+1, la:+(S.speed*.45).toFixed(1)}; }));
await shoot('lr-neon-L49-speed.png');
console.log(JSON.stringify({log,errs}));
await b.close(); srv.close(); process.exit(0);
