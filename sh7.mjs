import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=4780+(+process.argv[3]||0), ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const LI=+(process.argv[2]||0), LV=[0,1000,2500,5000,8000,12000];
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,150)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
await pg.waitForFunction(()=>window.__rider,{timeout:60000});
const r=await pg.evaluate((li,LV)=>{
  const g=window.__g,S=g.S; const a=LV[li];
  window.__placedShapes=[];
  g.startRun(777,a+10);
  for(let i=0;i<26;i++){ S.invul=999; S.pu.shield=0; g.step(1/60); }
  const placed=(window.__placedShapes||[]).slice();
  const mine=placed.filter(p=>p.level===li+1); const p0=mine[0];
  let ok=false;
  if(p0){
    S.s = p0.s + 92;                       /* just past the shape's start, before its main feature */
    window.__shapes.ensureTrack(S.s);      /* build the road at the new metre before moving there */
    ok=true;
  }
  for(let i=0;i<40;i++){ S.invul=999; S.pu.shield=0; S.boostT=0; g.step(0.05); }
  for(let i=0;i<10;i++){ S.invul=999; g.step(1/60); }
  g.renderer.render(g.scene,g.camera);
  return {lvl:S.level, s:+S.s.toFixed(1), spd:+S.speed.toFixed(1), placed, p0, teleported:ok, err:window.__shapeErr||null,
          png:g.renderer.domElement.toDataURL('image/png')};
},LI,LV);
fs.writeFileSync('/downloads/shapeL'+(LI+1)+'.png', Buffer.from(r.png.split(',')[1],'base64'));
delete r.png;
console.log(JSON.stringify({r,errs}));
await b.close(); srv.close(); process.exit(0);
