import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5104, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:40000}); await new Promise(r=>setTimeout(r,6000));
const info=await pg.evaluate(()=>{ const g=window.__g,S=g.S; g.startRun(777,0); let n=0; while(S.s<3600 && n++<40000){ S.invul=999; g.upd(1/60); }
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  if(window.__composer){window.__composer.render();}else{g.renderer.render(g.scene,g.camera);}
  const cr=g.scene.children.find(o=>o.name==='cityRoot'); const m=[]; if(cr) cr.traverse(o=>{ if(o.isMesh) m.push(o); });
  window.__cm=m; return {count:m.length, names:m.map((o,i)=>i+':'+o.material.type+':'+(o.geometry.index?o.geometry.index.count/3:0))}; });
await pg.screenshot({path:'/downloads/bis-base.png'});
for (let i=0;i<info.count;i++){
  await pg.evaluate((i)=>{ window.__cm[i].visible=false; if(window.__composer){window.__composer.render();}else{window.__g.renderer.render(window.__g.scene,window.__g.camera);} },i);
  await pg.screenshot({path:'/downloads/bis-'+i+'.png'});
  await pg.evaluate((i)=>{ window.__cm[i].visible=true; },i);
}
await pg.evaluate(()=>{ for(const m of window.__cm) m.visible=false; if(window.__composer){window.__composer.render();}else{window.__g.renderer.render(window.__g.scene,window.__g.camera);} });
await pg.screenshot({path:'/downloads/bis-all.png'});
console.log(JSON.stringify(info));
await b.close(); srv.close(); process.exit(0);
