import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5218, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,2500));
const out=await pg.evaluate(()=>{
  const g=window.__g, res={};
  for(const L of [1,2,3,4,5,6]){
    window.__startLevel(L); const S=g.S; S.paused=false; S.invul=99999;
    const seen=new Map();
    const base=g.levelAt?0:0;
    for(let s=0;s<2200;s+=40){ g.advance(s); for(const e of g.entities()){ if(e.type!=='block') continue; const key=Math.round(e.s)+'|'+e.lane; seen.set(key,e); } }
    let red=0, lethal=0, both=0, redNotLethal=0, lethalNotRed=0;
    const looksRed=e=>{ let r=false; if(e.m&&e.m.traverse) e.m.traverse(o=>{ const c=o.material&&o.material.color; if(c&&c.r>.85&&c.g<.3&&c.b<.25) r=true; }); return r; };
    for(const e of seen.values()){ const R=looksRed(e), Lt=!!e.lethal; if(R)red++; if(Lt)lethal++; if(R&&Lt)both++; if(R&&!Lt)redNotLethal++; if(Lt&&!R)lethalNotRed++; }
    res['L'+L]={blocks:seen.size,redOutline:red,lethal,redAndLethal:both,redButNotLethal:redNotLethal,lethalButNotRed:lethalNotRed};
  }
  return res;
});
console.log(JSON.stringify(out,null,1));
console.log('ERRS',JSON.stringify(errs.slice(0,3)));
await b.close(); srv.close(); process.exit(0);
