import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5231, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S,cam=g.camera,player=g.playerRef?g.playerRef():g.player;
  g.startRun(7); S.run=true;
  let worst=null,hist={};
  for(let i=0;i<36000;i++){ S.invul=1e9; S.over=false; g.upd(1/60);
    const d=cam.position.distanceTo(player.position);
    if(i>5){ const lv=S.level; if(!hist[lv]||d<hist[lv]) hist[lv]=+d.toFixed(2);
      if(!worst||d<worst.d) worst={d:+d.toFixed(3),s:Math.round(S.s),level:lv,frame:i,y:+S.y.toFixed(2),vy:+S.vy.toFixed(1),camFade:+(S.camFade||0).toFixed(2),camPush:+(S.camPush||0).toFixed(2)}; } }
  return {worst,hist,kindAt:(g.pts()[Math.min(g.pts().length-1,Math.round(worst.s/2))]||{}).kind};});
console.log(JSON.stringify(r));
await b.close(); srv.close(); process.exit(0);
