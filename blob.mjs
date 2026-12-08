import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5153, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3500));
const out=await pg.evaluate(()=>{ const g=window.__g,S=g.S; window.__startLevel(1);
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';}
  const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  const from=S.s; let n=0; while(S.s < from+598 && n++<40000){ S.invul=999; g.upd(1/60); } S.invul=999;
  const near=g.entities().filter(e=>e.alive && Math.abs(e.s-S.s)<4).map(e=>({t:e.type,lane:e.lane,s:+(e.s-S.s).toFixed(2),y:+((e.y||0)).toFixed(2)}));
  const pu=[]; g.player.traverse(o=>{ if(o.isMesh && o.geometry && /Sphere/.test(o.geometry.type)) pu.push({geo:o.geometry.type, r:o.geometry.parameters&&o.geometry.parameters.radius, y:+o.getWorldPosition(new window.__v3()).y.toFixed(2), mat:o.material&&o.material.type, col:o.material&&o.material.color&&o.material.color.getHexString()}); });
  return {playerS:+S.s.toFixed(1), near, spheresOnPlayer:pu.slice(0,6)}; });
console.log(JSON.stringify(out,null,1).slice(0,1400));
await b.close(); srv.close(); process.exit(0);
