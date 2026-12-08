import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5102, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:40000});
await new Promise(r=>setTimeout(r,6000));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S; g.startRun(777,0);
  let n=0; while(S.s<150 && n++<2000){ S.invul=999; g.step(0.2); }
  S.invul=999; g.upd(1/60);
  const gl=g.renderer.domElement,c2=document.createElement('canvas');c2.width=gl.width;c2.height=gl.height;const ctx=c2.getContext('2d');
  const px=(fx,fy)=>{ if(window.__composer) window.__composer.render(); else g.renderer.render(g.scene,g.camera); ctx.drawImage(gl,0,0); const d=ctx.getImageData(Math.floor(c2.width*fx),Math.floor(c2.height*fy),1,1).data; return [...d]; };
  const uu=(u)=>{try{const v=u&&u.value;if(v&&v.toArray)return v.toArray().map(x=>+x.toFixed(2));if(typeof v==='number')return +v.toFixed(2);return String(v);}catch(e){return 'err';}};
  const res={};
  let sky=null; g.scene.traverse(o=>{ if(o.isMesh&&o.material&&o.material.uniforms&&o.material.uniforms.topc) sky=o; });
  res.skyFound=!!sky;
  if(sky){ res.uniforms={hor:uu(sky.material.uniforms.hor),mid:uu(sky.material.uniforms.mid),top:uu(sky.material.uniforms.topc)}; }
  res.topBefore=px(.5,.06);
  if(sky){ sky.material.uniforms.mid.value.set(1,0,0); res.topMidRed=px(.5,.06); sky.material.uniforms.topc.value.set(0,1,0); res.topTopGreen=px(.5,.06); }
  return res;
});
console.log(JSON.stringify(out));
await b.close(); srv.close(); process.exit(0);
