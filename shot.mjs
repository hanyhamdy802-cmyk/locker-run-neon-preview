import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5077, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,300)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:90000});
const info=await pg.evaluate(()=>{
  const g=window.__g,S=g.S;
  g.renderer.setSize(150,300,false);
  g.startRun(777,0);
  let n=0; while(S.s<380 && n++<4000){ S.invul=999; S.pu.shield=0; S.boostT=0; g.step(0.2); }
  for(let i=0;i<40;i++){ S.invul=999; g.step(1/60); } for(let i=0;i<3;i++){ S.invul=999; g.upd(1/60); }
  g.renderer.setSize(390,844,false); for(let i=0;i<4;i++){ S.invul=999; g.step(1/60); }
  g.renderer.render(g.scene,g.camera);
  const hid=el=>el&&el.classList.contains('hidden');
  return {s:+S.s.toFixed(1), hearts:S.hearts, coins:S.coins, score:S.score, speed:+S.v?.toFixed?.(2),
    screens:[...document.querySelectorAll('.screen')].map(e=>({id:e.id,hidden:hid(e)})),
    hudHidden:hid(document.getElementById('hud')), city:window.__city?window.__city():null};
});
await new Promise(r=>setTimeout(r,3600));
await pg.screenshot({path:'/downloads/lr-neon-L2.png'});
console.log(JSON.stringify({info,errs}));
await b.close(); srv.close(); process.exit(0);
