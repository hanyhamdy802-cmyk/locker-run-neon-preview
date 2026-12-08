import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5231, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:320,height:692,deviceScaleFactor:1,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,2500));
// stage: a real L1 run, magnet held on, three waves of coins in all three lanes so the pull comes from the side
await pg.evaluate(()=>{
  const g=window.__g,S=g.S,T=window.__THREE; g.startRun(10101);
  S.invul=99999; S.pu.magnet=8;
  const mk=(s,lane)=>{ const f=g.sample(s); const pos=f.p.clone().addScaledVector(f.R,lane*2.4).addScaledVector(f.U,1.0);
    const m=new T.Mesh(window.__coinGeo, window.__coinMat); m.position.copy(pos); g.scene.add(m);
    const e={type:'coin',s,lane,y:1.0,m,alive:true}; g.entities().push(e); return e; };
  let n=0;
  for(const base of [18,55,95]) for(let i=0;i<9;i++){ const s=base+i*4.2; mk(s, (i%3)-1); n++; }
  window.__staged=n;
});
const N=100; let staged=await pg.evaluate(()=>window.__staged);
for(let i=1;i<=N;i++){
  await pg.evaluate(()=>{ const g=window.__g,S=g.S; S.pu.magnet=8; S.invul=99999; g.upd(1/60); g.upd(1/60); g.upd(1/60); g.render(); });
  await pg.screenshot({path:`/tmp/frames/f${String(i).padStart(4,'0')}.png`});
}
const fin=await pg.evaluate(()=>({coins:window.__g.S.coins, s:+window.__g.S.s.toFixed(1), staged:window.__staged, flights:0}));
console.log('STAGED',staged,'FINAL',JSON.stringify(fin));
await b.close(); srv.close(); process.exit(0);
