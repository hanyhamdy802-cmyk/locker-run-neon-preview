import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5100, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:40000});
await new Promise(r=>setTimeout(r,6000));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,THREE=window.__THREE; g.startRun(777,0);
  let n=0; while(S.s<150 && n++<2000){ S.invul=999; g.step(0.2); }
  S.invul=999; g.upd(1/60);
  const gl=g.renderer.domElement,c2=document.createElement('canvas');c2.width=gl.width;c2.height=gl.height;const ctx=c2.getContext('2d');
  const sample=()=>{ window.__composer?window.__composer.render():g.renderer.render(g.scene,g.camera); ctx.drawImage(gl,0,0); const W=c2.width,H=c2.height;
    const d=ctx.getImageData(Math.floor(W*.42),Math.floor(H*.50),Math.floor(W*.16),Math.floor(H*.12)).data; let s=0,mx=0; for(let i=0;i<d.length;i+=4){const l=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];s+=l;if(l>mx)mx=l;} return {mean:+(s/(d.length/4)).toFixed(1),max:+mx.toFixed(0)}; };
  const res={base:sample()};
  const spots=[],points=[];
  g.scene.traverse(o=>{ if(o.isSpotLight) spots.push(o); if(o.isPointLight) points.push(o); });
  const sv=spots.map(s=>s.intensity), pv=points.map(p=>p.intensity);
  spots.forEach(s=>s.intensity=0); res.noSpot=sample(); spots.forEach((s,i)=>s.intensity=sv[i]);
  points.forEach(p=>p.intensity=0); res.noPoint=sample(); points.forEach((p,i)=>p.intensity=pv[i]);
  res.spots=spots.map(s=>({i:+s.intensity.toFixed(1),d:s.distance,col:s.color.getHexString()}));
  res.points=points.map(s=>({i:+s.intensity.toFixed(1),d:s.distance,col:s.color.getHexString()}));
  res.bloom=window.__bloom?{s:window.__bloom.strength,t:window.__bloom.threshold}:null;
  return res;
});
console.log(JSON.stringify(out));
await b.close(); srv.close(); process.exit(0);
