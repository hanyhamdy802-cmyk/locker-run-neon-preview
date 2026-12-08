import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=4800+(+process.argv[3]||0), ROOT=path.resolve('dist');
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
  const g=window.__g,S=g.S,THREE=window.__THREE; const a=LV[li];
  window.__placedShapes=[]; window.__shapeErr=null;
  g.startRun(777,a+10);
  window.__shapes.ensureTrack(a+640);            /* build + trigger the placer */
  const placed=(window.__placedShapes||[]).slice();
  const mine=placed.filter(p=>p.level===li+1); const p0=mine[0];
  if(!p0) return {lvl:li+1, placed, err:'shape not placed', png:null};
  const F0=window.__shapes.frameAt(p0.s), F1=window.__shapes.frameAt(p0.s+70);
  const cam=new THREE.PerspectiveCamera(70, 390/844, 0.1, 900);
  cam.position.copy(F0.p).addScaledVector(F0.U,4.6).addScaledVector(F0.F,-16);
  const look=F1.p.clone().addScaledVector(F1.U,1.6);
  cam.lookAt(look); cam.updateMatrixWorld(true);
  g.renderer.setSize(390,844,false);
  g.renderer.render(g.scene,cam);
  return {lvl:li+1, name:p0.name, s:p0.s, len:p0.len, radius:p0.radius, clamped:p0.clamped, placed, err:window.__shapeErr||null,
          png:g.renderer.domElement.toDataURL('image/png')};
},LI,LV);
if(r.png){ fs.writeFileSync('/downloads/shapecam-L'+r.lvl+'.png', Buffer.from(r.png.split(',')[1],'base64')); delete r.png; }
console.log(JSON.stringify({r,errs}));
await b.close(); srv.close(); process.exit(0);
