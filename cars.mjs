import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5116, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:1200,height:820,deviceScaleFactor:1});
pg.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,240)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__carBuild,{timeout:60000});
await new Promise(r=>setTimeout(r,5000));
await pg.evaluate(()=>{ document.querySelectorAll('body > *').forEach(el=>{ if(el.tagName!=='CANVAS' && el.tagName!=='SCRIPT') el.style.display='none'; }); const c=document.querySelector('canvas'); if(c){c.style.position='fixed';c.style.left='0';c.style.top='0';c.style.width='1200px';c.style.height='820px';} });
const out=await pg.evaluate(()=>{
  const TH=window.__THREE, R=window.__dbg.renderer;
  const sc=new TH.Scene(); sc.background=new TH.Color(0x05060c); sc.fog=new TH.FogExp2(0x05060c,0.02);
  const cam=new TH.PerspectiveCamera(30, 1200/820, 0.1, 400);
  const hemi=new TH.HemisphereLight(0x8fb8ff,0x0a0a12,0.9); sc.add(hemi);
  const key=new TH.DirectionalLight(0xbfd8ff,1.2); key.position.set(-6,9,-10); sc.add(key);
  const rim=new TH.DirectionalLight(0x7f5bff,0.8); rim.position.set(8,4,10); sc.add(rim);
  // wet-ish floor: dark plane with the road's own tint
  const fl=new TH.Mesh(new TH.PlaneGeometry(120,120).rotateX(-Math.PI/2), new TH.MeshStandardMaterial({color:0x05070c, roughness:.35, metalness:.25}));
  fl.position.y=0; sc.add(fl);
  const fams=['mercedes','mercedes','mercedes','mercedes','mercedes','bmw','ferrari','lamborghini','maybach','coupe','cabriolet'];
  const eras=[0,2,4,6,8,0,0,0,0,0,0];
  const cols=[0x22d3ee,0x22d3ee,0x22d3ee,0x22d3ee,0x22d3ee,0xffc84a,0xff2a18,0xa855f7,0xffc84a,0x22d3ee,0xa855f7];
  const gs=[]; let x=-13.5;
  for (let i=0;i<fams.length;i++){
    const c=window.__carBuild({fam:fams[i], era:eras[i], color:cols[i]});
    c.position.set(x + i*2.7, 0, 0);
    c.rotation.y = Math.PI*0.06;   // slight angle so the profile reads
    sc.add(c); gs.push(c);
  }
  // the runner for scale, off to the left
  cam.position.set(0.6, 4.0, 16.5); cam.lookAt(0.6, 1.1, 0);
  R.setSize(1200,820,false); R.render(sc,cam);
  return {cars:gs.map(c=>c.userData)};
});
console.log('CARS', out.cars.length, JSON.stringify(out.cars.slice(0,3)));
await pg.screenshot({path:'/downloads/cars-lineup.png'});
await b.close(); srv.close(); process.exit(0);
