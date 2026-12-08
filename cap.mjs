import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5400+Math.floor(Math.random()*500), ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const [levelA,targetA,outA,modeA,dprA]=process.argv.slice(2); const level=+levelA||1, target=+targetA||0, out=outA||'/downloads/probe.png', mode=modeA||'play', DPR=+dprA||2;
const T0=Date.now(); const log=(m)=>console.log(((Date.now()-T0)/1000).toFixed(1)+'s '+m);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:412,height:915,deviceScaleFactor:DPR,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:120000}); log('ready');
await new Promise(r=>setTimeout(r,800));
if(mode==='menu'){ await pg.screenshot({path:out}); log('shot'); }
else{
  await pg.evaluate(n=>window.__startLevel(n),level);
  while(true){ const st=await pg.evaluate(()=>({s:window.__g.S.s,over:window.__g.S.over})); if(st.s>=target||st.over){ log('at '+st.s.toFixed(1)); break;} await new Promise(r=>setTimeout(r,100)); }
  await pg.screenshot({path:out}); log('shot');
}
const fin=await pg.evaluate(()=>({s:+window.__g.S.s.toFixed(1),spd:+window.__g.S.speed.toFixed(1),rate:window.__runRate,loop:window.__loopFrames,comp:window.__composerFrames,over:window.__g.S.over,w:innerWidth,h:innerHeight,dpr:devicePixelRatio}));
console.log('FINAL '+JSON.stringify(fin));
await b.close(); srv.close(); process.exit(0);
