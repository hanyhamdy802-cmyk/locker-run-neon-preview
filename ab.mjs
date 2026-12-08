import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5139, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,4000));
const base=await pg.evaluate(()=>{ const g=window.__g,S=g.S; g.startRun(10101,0);
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  let n=0; while(S.s<216 && n++<40000){ S.invul=999; g.upd(1/60);} S.invul=999; S.paused=true;
  return {hasRim:!!window.__rimMat, hasBloom:!!window.__bloom, s:+S.s.toFixed(0)}; });
console.log('HOOKS',JSON.stringify(base));
const shot=async(tag,rim,bloom)=>{ const st=await pg.evaluate((rim,bloom)=>{ const g=window.__g;
    const m=window.__rimMat; let sh=null;
    if(m&&m.onBeforeCompile){ /* the uniforms are created inside onBeforeCompile; force a compile if not cached */
      if(!m.userData.sh){ const fake={uniforms:{},vertexShader:'#include <common>\n#include <defaultnormal_vertex>',fragmentShader:'#include <common>\nvec3 totalEmissiveRadiance = emissive;'}; m.onBeforeCompile(fake); m.userData.sh=fake.uniforms; }
      sh=m.userData.sh; if(sh.uRimGain) sh.uRimGain.value = rim;
    }
    if(window.__bloom) window.__bloom.enabled = bloom;
    if(window.__composer)window.__composer.render();else g.renderer.render(g.scene,g.camera);
    return {gain: sh&&sh.uRimGain?sh.uRimGain.value:-1, bloom: window.__bloom?window.__bloom.enabled:null}; }, rim, bloom);
  console.log(tag, JSON.stringify(st));
  await pg.screenshot({path:'/downloads/ab-'+tag+'.png'}); };
await shot('rim-on',1.75,true); await shot('rim-off',0,true); await shot('bloom-off',1.75,false); await shot('both-off',0,false);
await b.close(); srv.close(); process.exit(0);
