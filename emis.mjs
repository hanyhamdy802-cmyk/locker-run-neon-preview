import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5256, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,2000));
const out=await pg.evaluate(()=>{
  const av=window.__g.player; const mats=[]; let n=0;
  av.scene?0:0;
  av.traverse? av.traverse(o=>{ n++; if(o.isMesh&&o.material){ const ms=Array.isArray(o.material)?o.material:[o.material];
    for(const m of ms) mats.push({mesh:o.name||'(unnamed)', mat:m.name||'(unnamed)', type:m.type, emissive: m.emissive? '#'+m.emissive.getHexString():null,
      emissiveIntensity: m.emissiveIntensity, emissiveMap: !!m.emissiveMap, color:'#'+(m.color?m.color.getHexString():'000000'), side:m.side, transparent:!!m.transparent, opacity:m.opacity}); } }) : 0;
  return {objects:n, meshCount:mats.length, mats:mats.slice(0,40), url: window.__playerUrl||null};
});
console.log(JSON.stringify(out,null,1).slice(0,4000));
await b.close(); srv.close(); process.exit(0);
