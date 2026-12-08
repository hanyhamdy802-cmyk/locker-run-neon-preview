import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5230, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,1500));
// real run from the go button, sampled at 1.2 s and 2.5 s of real time
await pg.evaluate(()=>{ const g=window.__g; g.startRun(10101); });
const snap=async(tag)=>{ const s=await pg.evaluate(()=>{ const g=window.__g,S=g.S; const bn=document.getElementById('banner'); const cs=getComputedStyle(bn);
  return {meters:document.getElementById('meters').textContent, lvl:document.getElementById('lvl').textContent, hits:document.getElementById('hits').textContent,
          score:document.getElementById('dist').textContent, bannerOpacity:+cs.opacity, bannerShow:bn.classList.contains('show'), bannerText:bn.textContent.trim().slice(0,40),
          bannerTop:bn.getBoundingClientRect().top, bannerH:bn.getBoundingClientRect().height, S:{s:+S.s.toFixed(1),level:S.level,hits:S.hits||0,over:!!S.over}}; });
  await pg.screenshot({path:`/downloads/banner-${tag}.png`}); console.log(tag, JSON.stringify(s)); };
await new Promise(r=>setTimeout(r,1200)); await snap('1200ms');
await new Promise(r=>setTimeout(r,1300)); await snap('2500ms');
// death + restart: does the restart reset hearts and the level label?
const after=await pg.evaluate(()=>{ const g=window.__g,S=g.S; S.hits=2; S.over=true; S.overT=0;
  document.getElementById('again').click();
  return {hits:S.hits||0, level:S.level, lvl:document.getElementById('lvl').textContent, hearts:document.getElementById('hits').textContent,
          bannerText:document.getElementById('banner').textContent.trim().slice(0,40), s:+S.s.toFixed(1), pu:{...S.pu}}; });
console.log('AFTER-RESTART', JSON.stringify(after));
await new Promise(r=>setTimeout(r,400)); await pg.screenshot({path:'/downloads/banner-restart.png'});
await b.close(); srv.close(); process.exit(0);
