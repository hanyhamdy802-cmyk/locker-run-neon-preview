import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5127, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,4000));
await pg.evaluate(()=>{ const g=window.__g; g.startRun(777,0); const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  const S=g.S; let n=0; while(S.s<120 && n++<20000){ S.invul=999; g.upd(1/60);} S.invul=999; });
const shot=async(tag,on)=>{ await pg.evaluate((on)=>{ const g=window.__g,S=g.S; S.pu.shield = on?12:0; S.boostT=0;
    let bub=null; g.scene.traverse(o=>{ if(o.geometry&&o.geometry.type==='SphereGeometry'&&o.material&&o.material.color&&o.material.color.getHexString()==='3aa0ff') bub=o; });
    if(bub){ bub.visible=!!on; bub.material.color.set(0x3aa0ff); bub.material.opacity=0.05; bub.material.blending=2; }
    if(window.__composer)window.__composer.render();else g.renderer.render(g.scene,g.camera); }, on);
  await pg.screenshot({path:'/downloads/ab-'+tag+'.png'}); };
await shot('shieldoff',false); await shot('shieldon',true);
console.log('done');
await b.close(); srv.close(); process.exit(0);
