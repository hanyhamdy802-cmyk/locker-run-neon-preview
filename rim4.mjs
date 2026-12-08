import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5193, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
const errs=[]; pg.on('console',m=>{ if(m.type()==='error') errs.push(m.text().slice(0,200)); });
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3500));
const info=await pg.evaluate(()=>{ const g=window.__g,S=g.S; window.__startLevel(1);
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  S.paused=false; let n=0; while(S.s<600 && n++<400000){ S.invul=999; g.upd(1/60); } S.invul=999; S.paused=true;
  const P=window.__composer.passes, op=window.__outline.pass;
  const d={passes:P.map(p=>({t:p.constructor.name,en:p.enabled!==false,rts:!!p.renderToScreen, u:p.uniforms?Object.keys(p.uniforms):null})),
    idx:P.indexOf(op), uOn:op.uniforms.uOn.value, tMaskSame: op.uniforms.tMask.value===window.__outline.rt.texture,
    uPx:[op.uniforms.uPx.value.x, op.uniforms.uPx.value.y], maskTexW: window.__outline.rt.texture.image? window.__outline.rt.texture.image.width : null};
  return d; });
console.log(JSON.stringify(info,null,1));
// huge dilation probe: if the pass runs at all the frame near the runner turns red
await pg.evaluate(()=>{ const op=window.__outline.pass; op.uniforms.uPx.value.set(0.06,0.06); op.uniforms.uOn.value=1; window.__outlineOn=true; window.__silhouetteMask(); window.__composer.render(); });
await pg.screenshot({path:'/downloads/rim-probe.png'});
console.log('errors', JSON.stringify(errs.slice(0,5)));
await b.close(); srv.close(); process.exit(0);
