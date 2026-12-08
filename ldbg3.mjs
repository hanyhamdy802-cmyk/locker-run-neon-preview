import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5219, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,2500));
const out=await pg.evaluate(()=>{
  const g=window.__g, R={};
  const a=g.OB.make(2,true), c=g.OB.make(2,false);
  R.makeTrue = a.m.userData.lethal; R.makeFalse = c.m.userData.lethal;
  R.makeTrueHasField = ('lethal' in a.m.userData);
  // count property presence per level
  const per={};
  for(const L of [1,6]){ window.__startLevel(L); const S=g.S; S.invul=99999; const seen=new Map();
    for(let s=0;s<1500;s+=25){ g.advance(s); for(const e of g.entities()) if(e.type==='block') seen.set(Math.round(e.s)+'|'+e.lane,e); }
    let has=0, not=0, tru=0; for(const e of seen.values()){ if('lethal' in e){has++; if(e.lethal) tru++;} else not++; }
    per['L'+L]={blocks:seen.size, hasField:has, noField:not, lethalTrue:tru};
  }
  R.per=per; return R;
});
console.log(JSON.stringify(out,null,1));
console.log('ERRS',JSON.stringify(errs.slice(0,3)));
await b.close(); srv.close(); process.exit(0);
