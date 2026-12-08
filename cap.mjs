import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5195, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3500));
const out=await pg.evaluate(()=>{ const g=window.__g,S=g.S; window.__startLevel(1);
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  S.paused=false; let n=0; while(S.s<120 && n++<200000){ S.invul=999; g.upd(1/60); } S.invul=999; S.paused=true; window.__composer.render();
  const d=new window.__THREE.Vector3(); g.camera.getWorldDirection(d);
  const rw=new window.__THREE.Vector3(); (window.__rigRoot||window.__avatarModel).getWorldPosition(rw);
  const rigY = window.__rigRoot? window.__rigRoot.rotation.y : (window.__avatarModel&&window.__avatarModel.parent? window.__avatarModel.parent.rotation.y : null);
  return {s:+S.s.toFixed(1), cam:[+g.camera.position.x.toFixed(2),+g.camera.position.y.toFixed(2),+g.camera.position.z.toFixed(2)],
    camDir:[+d.x.toFixed(2),+d.y.toFixed(2),+d.z.toFixed(2)], riderWorld:[+rw.x.toFixed(2),+rw.y.toFixed(2),+rw.z.toFixed(2)], rigYaw: rigY===null?null:+rigY.toFixed(3),
    outlineOn: !!window.__outlineOn, maskPx:(()=>{const rt=window.__outline.rt;const buf=new Uint8Array(rt.width*rt.height*4);g.renderer.readRenderTargetPixels(rt,0,0,rt.width,rt.height,buf);let c=0;for(let i=0;i<buf.length;i+=4)if(buf[i]>8)c++;return c;})()}; });
console.log(JSON.stringify(out));
await pg.screenshot({path:'/downloads/yaw-after.png'});
await b.close(); srv.close(); process.exit(0);
