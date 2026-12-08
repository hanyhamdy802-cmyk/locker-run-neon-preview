import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=4900+(+process.argv[3]||0), ROOT=path.resolve('dist');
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
  const cheap=(on)=>g.renderer.setSize(on?150:390, on?300:844, false);
  const runTo=(target,dt)=>{ let n=0; while(S.s < a+target && n++<1500){ S.invul=999; S.pu.shield=0; S.boostT=0; g.step(dt); } return n; };
  window.__placedShapes=[]; window.__shapeErr=null;
  cheap(true);
  g.startRun(777,a+10); runTo(300,0.5);
  const placed=(window.__placedShapes||[]).slice();
  const mine=placed.filter(p=>p.level===li+1); const p0=mine[0];
  if(!p0){ cheap(false); return {lvl:li+1, placed, err:'shape not placed'}; }
  const target=(p0.s-a)+30;                       /* shoot 30 m past the shape start, as main asked */
  g.startRun(777,a+10); runTo(target-30,0.5);    /* coarse ride, then fine */
  runTo(target,1/60);
  for(let i=0;i<25;i++){ S.invul=999; g.step(1/60); }
  cheap(false);
  for(let i=0;i<4;i++){ S.invul=999; g.step(1/60); }
  g.renderer.render(g.scene,g.camera);
  return {lvl:li+1, name:p0.name, shapeS:p0.s, target:a+target, camS:+S.s.toFixed(1), spd:+S.speed.toFixed(1), placed, err:window.__shapeErr||null,
          png:g.renderer.domElement.toDataURL('image/png')};
},LI,LV);
if(r.png){ fs.writeFileSync('/downloads/shapev2-L'+r.lvl+'.png', Buffer.from(r.png.split(',')[1],'base64')); delete r.png; }
console.log(JSON.stringify({r,errs}));
await b.close(); srv.close(); process.exit(0);
