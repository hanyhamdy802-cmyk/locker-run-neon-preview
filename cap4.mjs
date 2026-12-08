import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5203, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3500));
await pg.evaluate(()=>{ const g=window.__g,S=g.S,T=window.__THREE; window.__startLevel(1);
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  S.paused=false; let n=0; while(S.s<12 && n++<200000){ S.invul=999; g.upd(1/60); } S.invul=999; S.paused=true;
  const mats=[]; window.__avatarModel.traverse(o=>{ if(o.isMesh&&o.material){ (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{ if(!m.__base){ m.__base={c:m.color?m.color.clone():null,e:m.emissive?m.emissive.clone():null}; mats.push(m);} }); } });
  window.__mats=mats;
  // character-only lights: lights on layer 1 do not touch the world, which is all on layer 0
  const fill=new T.DirectionalLight(0xb9c6ff, 0.0); fill.layers.set(1); fill.position.set(0.4,1.2,1.0); g.scene.add(fill);
  const hemi=new T.HemisphereLight(0x9fb0d0, 0x120a10, 0.0); hemi.layers.set(1); g.scene.add(hemi);
  window.__fill=fill; window.__hemi=hemi;
  window.__setFill=(d,h,e)=>{ fill.intensity=d; hemi.intensity=h; for(const m of window.__mats){ if(m.emissive&&m.__base.e){ m.emissive.copy(m.__base.e); if(e) m.emissive.add(new T.Color(e)); } m.needsUpdate=true; } window.__composer.render(); };
});
const variants=[['A-base',0,0,0],['B-emis',0,0,0x0a0a0c],['C-fill',0.55,0,0],['D-fill-hemi',0.5,0.25,0x060608],['E-strong',0.9,0.35,0x08080a]];
for(const [name,d,h,e] of variants){
  await pg.evaluate((d,h,e)=>window.__setFill(d,h,e), d,h,e);
  await pg.screenshot({path:`/downloads/fill2-${name}.png`});
  console.log('shot',name);
}
await b.close(); srv.close(); process.exit(0);
