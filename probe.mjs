import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5300+Math.floor(Math.random()*400), ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const args=process.argv.slice(2); const level=+args[0]||1, target=+args[1]||0, out=args[2]||'/downloads/probe.png', mode=args[3]||'play';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:412,height:915,deviceScaleFactor:2,hasTouch:true,isMobile:true});
const logs=[]; const T0=Date.now(); const log=(m)=>console.log('['+((Date.now()-T0)/1000).toFixed(1)+'s]',m); log('launched'); pg.on('console',m=>logs.push(m.text()));
log('goto'); await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
log('waitReady'); await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:120000});
await new Promise(r=>setTimeout(r,1200));
if(mode==='menu'){ await pg.screenshot({path:out}); }
else{
  await pg.evaluate(n=>window.__startLevel(n),level);
  const t0=Date.now();
  while(true){ const st=await pg.evaluate(()=>({s:window.__g.S.s,run:window.__g.S.run,over:window.__g.S.over,lvl:window.__g.S.level,spd:window.__g.S.speed,rate:window.__runRate})); if(st.s>=target||st.over||Date.now()-t0>90000){ console.log('AT',JSON.stringify(st)); break;} await new Promise(r=>setTimeout(r,120)); }
  await pg.screenshot({path:out});
}
const fin=await pg.evaluate(()=>({s:+window.__g.S.s.toFixed(1),spd:+window.__g.S.speed.toFixed(1),rate:window.__runRate,loop:window.__loopFrames,comp:window.__composerFrames,over:window.__g.S.over,dpr:devicePixelRatio,w:innerWidth,h:innerHeight}));
console.log('FINAL',JSON.stringify(fin));
if(logs.length) console.log('LOGS',logs.slice(-8).join(' | '));
await b.close(); srv.close(); process.exit(0);
