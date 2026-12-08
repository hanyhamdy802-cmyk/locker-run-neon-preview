import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5197, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3500));
const out=await pg.evaluate(()=>{ const g=window.__g,S=g.S,T=window.__THREE; window.__startLevel(1);
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  S.paused=false; let n=0; while(S.s<600 && n++<400000){ S.invul=999; g.upd(1/60); } S.invul=999; S.paused=true;
  window.__outlineOn=true; window.__outline.pass.uniforms.uOn.value=1; window.__silhouetteMask(); window.__composer.render();
  // bone-facing instrument: where the hands sit relative to the chest, along the camera's view axis
  const bones={}; const v=new T.Vector3(); const want=/hand|headfront|head|spine2|spine1|spine$|hips|foot|toe/i;
  window.__avatarModel.traverse(o=>{ if(o.isBone && want.test(o.name||'')){ o.getWorldPosition(v); bones[o.name]=[+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)]; } });
  const cd=new T.Vector3(); g.camera.getWorldDirection(cd);
  const rw=new T.Vector3(); window.__avatarModel.getWorldPosition(rw);
  return {s:+S.s.toFixed(0), camZ:+g.camera.position.z.toFixed(2), riderZ:+rw.z.toFixed(2), camDirZ:+cd.z.toFixed(3), bones: bones,
    }; });
console.log(JSON.stringify(out,null,1));
await pg.screenshot({path:'/downloads/yaw-back-600.png'});
await b.close(); srv.close(); process.exit(0);
