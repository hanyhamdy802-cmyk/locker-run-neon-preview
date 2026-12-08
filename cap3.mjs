import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5201, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3500));
// snapshot the loaded material values once, so each variant starts from the same base
const base=await pg.evaluate(()=>{ const g=window.__g,S=g.S; window.__startLevel(1);
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  S.paused=false; let n=0; while(S.s<12 && n++<200000){ S.invul=999; g.upd(1/60); } S.invul=999; S.paused=true;
  const mats=[]; window.__avatarModel.traverse(o=>{ if(o.isMesh&&o.material){ const ms=Array.isArray(o.material)?o.material:[o.material]; ms.forEach(m=>{ if(!m.__base){ m.__base={c:m.color?m.color.clone():null,e:m.emissive?m.emissive.clone():null}; mats.push(m); } }); } });
  window.__mats=mats; return {count:mats.length}; });
console.log('mats', JSON.stringify(base));
const shots=[['A-current',1.0,0],['B-fill16',1.6,0],['C-fill25',2.5,0],['D-fill16-emis',1.6,0.05]];
for (const [name,scale,emis] of shots){
  await pg.evaluate((sc,em)=>{ for(const m of window.__mats){ if(m.color&&m.__base.c) m.color.copy(m.__base.c).multiplyScalar(sc); if(m.emissive&&m.__base.e) m.emissive.copy(m.__base.e).multiplyScalar(1+em*40); m.needsUpdate=true; } window.__composer.render(); }, scale, emis);
  await pg.screenshot({path:`/downloads/fill-${name}.png`});
  console.log('shot', name);
}
await b.close(); srv.close(); process.exit(0);
