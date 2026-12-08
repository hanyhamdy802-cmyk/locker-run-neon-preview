import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5102, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:40000});
await new Promise(r=>setTimeout(r,6000));
const st=await pg.evaluate(()=>{
  const g=window.__g,S=g.S;
  g.startRun(777,0);
  let n=0; while(S.s<60 && n++<3000){ S.invul=999; g.step(0.2); }
  for(let i=0;i<2;i++){ S.invul=999; g.upd(1/60); }
  // one car, placed straight ahead of the camera at 12 m, so the prefab can be inspected in the real lighting
  { const d=new window.__THREE.Vector3(); g.camera.getWorldDirection(d); d.y=0; d.normalize();
    const p=g.player.position.clone().addScaledVector(d,12);
    const side=new window.__THREE.Vector3(-d.z,0,d.x);
    for(let v=0;v<6;v++){ const car=g.OB.make(v).m; const off=(v-2.5)*1.55;
      car.position.set(p.x+side.x*off, g.player.position.y, p.z+side.z*off);
      car.rotation.y=Math.atan2(d.x,d.z)+Math.PI; g.scene.add(car); } }
  if(window.__composer){ window.__composer.render(); } else { g.renderer.render(g.scene,g.camera); }
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';}
  const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  return {mats:window.__avatarMats, refl:!!window.__g.scene, s:+S.s.toFixed(1),speed:+(S.speed||0).toFixed(2),coins:S.coins,
    hud:{m:document.getElementById('meters').textContent,spd:document.getElementById('spd').textContent,score:document.getElementById('dist').textContent}};
});
await pg.screenshot({path:'/downloads/lr-neon-L46.png'});
console.log(JSON.stringify({st,errs}));
await b.close(); srv.close(); process.exit(0);
