import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5107, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:40000}); await new Promise(r=>setTimeout(r,6000));
const out=await pg.evaluate(()=>{ const g=window.__g,S=g.S,T=window.__THREE; g.startRun(777,0); let n=0;
  while(S.s<9200 && n++<60000){ S.invul=999; g.upd(1/60); }
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  g.renderer.render(g.scene,g.camera);
  const chain=o=>{ const a=[]; let p=o; for(let i=0;i<6&&p;i++){ a.push((p.name||p.type)+(p.userData&&p.userData.pool?'(pool)':'')); p=p.parent; } return a.join(' < '); };
  const rc=new T.Raycaster(); const res=[];
  for (const p of [[300,470],[340,500],[270,430],[360,455]]) {
    const ndc=new T.Vector2((p[0]/390)*2-1, -((p[1]/844)*2-1));
    rc.setFromCamera(ndc, g.camera);
    const hits=rc.intersectObjects(g.scene.children,true).slice(0,3).map(h=>({d:+h.distance.toFixed(1), mat:h.object.material?h.object.material.type:'', col:h.object.material&&h.object.material.color?'#'+h.object.material.color.getHexString():'', emis:h.object.material&&h.object.material.emissive?'#'+h.object.material.emissive.getHexString():'', tris:h.object.geometry&&h.object.geometry.index?h.object.geometry.index.count/3:0, chain:chain(h.object)}));
    res.push({px:p[0],py:p[1],hits});
  }
  return {s:+S.s.toFixed(0), lv:S.level+1, res};
});
console.log(JSON.stringify(out,null,1).slice(0,4500));
await b.close(); srv.close(); process.exit(0);
