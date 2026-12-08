import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5097, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:40000});
await new Promise(r=>setTimeout(r,7000));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,THREE=window.__THREE; g.startRun(777,0);
  let n=0; while(S.s<150 && n++<2000){ S.invul=999; g.step(0.2); }
  S.invul=999; g.upd(1/60);
  const res={};
  res.url=location.href;
  res.scriptSrc=[...document.querySelectorAll('script[src]')].map(s=>s.getAttribute('src'));
  res.canvases=[...document.querySelectorAll('canvas')].map(c=>({w:c.width,h:c.height,vis:getComputedStyle(c).visibility,disp:getComputedStyle(c).display,isRenderer:c===g.renderer.domElement,ctx2d:!!c.getContext}));
  const css=(el)=>{const st=getComputedStyle(el);return {bg:st.backgroundColor,bgi:st.backgroundImage.slice(0,120)};};
  res.css={body:css(document.body),stage:css(document.getElementById('stage')),canvas:css(g.renderer.domElement)};
  res.alpha=g.renderer.getContext().getContextAttributes().alpha;
  res.frames={composer:window.__composerFrames||0,loop:window.__loopFrames||0};
  const gl=g.renderer.domElement,c2=document.createElement('canvas');c2.width=gl.width;c2.height=gl.height;const ctx=c2.getContext('2d');
  const sample=()=>{ctx.drawImage(gl,0,0);const W=c2.width,H=c2.height;const d=ctx.getImageData(0,0,W,Math.floor(H*.35)).data;let s=0;for(let i=0;i<d.length;i+=4)s+=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];return +(s/(d.length/4)).toFixed(1);};
  res.skyTop=sample();
  if(window.__bloom){ const st=window.__bloom.strength,th=window.__bloom.threshold; window.__bloom.strength=10; window.__bloom.threshold=0; if(window.__composer) window.__composer.render(); res.skyTopBloom10=sample(); window.__bloom.strength=st; window.__bloom.threshold=th; }
  let sky=null; g.scene.traverse(o=>{ if(o.isMesh&&o.material&&o.material.uniforms&&o.material.uniforms.topc) sky=o; });
  const uu=(u)=>{try{const v=u&&u.value;if(v&&v.toArray)return v.toArray().map(x=>+x.toFixed(3));if(typeof v==='number')return +v.toFixed(3);return String(v);}catch(e){return 'err';}};
  res.skyUniforms=sky?{hor:uu(sky.material.uniforms.hor),mid:uu(sky.material.uniforms.mid),top:uu(sky.material.uniforms.topc),visible:sky.visible}:null;
  return res;
});
console.log(JSON.stringify(out));
await b.close(); srv.close(); process.exit(0);
