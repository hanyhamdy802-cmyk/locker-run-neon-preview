import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5171, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3000));
for (const [tag,ry] of [['pi',Math.PI],['zero',0]]) {
  const o=await pg.evaluate((ry)=>{ const g=window.__g,S=g.S; window.__startLevel(1);
    const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';}
    const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
    const from=S.s; let n=0; while(S.s<from+60 && n++<20000){ S.invul=999; g.upd(1/60);} S.invul=999;
    if(window.__rigRoot) window.__rigRoot.rotation.y = ry;
    const T=window.__THREE; if(!window.__origMats){ window.__origMats=[]; window.__g.player.traverse(o=>{ if(o.isMesh){ window.__origMats.push([o,o.material]); o.material=new T.MeshStandardMaterial({color:0x9aa4b8, roughness:.6, metalness:0, emissive:0x223044, emissiveIntensity:.6}); } }); }
    S.paused=true; window.__composer.render(); return {s:+S.s.toFixed(0), ry}; }, ry);
  await pg.screenshot({path:'/downloads/face-'+tag+'.png'}); console.log(JSON.stringify(o));
}
await b.close(); srv.close(); process.exit(0);
