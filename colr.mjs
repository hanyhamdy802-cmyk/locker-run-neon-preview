import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5211, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3000));
const out=await pg.evaluate(()=>{ const g=window.__g, res=[];
  for(let i=0;i<6;i++){
    window.__startLevel(i+1); window.__collectOn=true; window.__collectMap=new Map();
    const st=[0,1000,2500,5000,8000,12000][i];
    for(let s=st;s<=st+2000;s+=4) g.advance(s);
    const ents=[...window.__collectMap.values()]; window.__collectOn=false;
    res.push({level:i+1, n:ents.length});
  }
  return res; });
console.log(JSON.stringify(out));
// colour probe on live entities at L1 and L4
const probe=await pg.evaluate(()=>{ const g=window.__g;
  const res=[];
  for(const lv of [1,4]){
    window.__startLevel(lv); const S=g.S; S.paused=false; S.invul=999;
    for(let k=0;k<600;k++) g.upd(1/60);
    const ents=(g.entities||[]).filter(e=>!(e.type==='coin'||e.type==='pu'));
    const cls={red:0,other:0,noMat:0}; const samples=[];
    for(const e of ents){
      const mats=[]; if(e.m){ if(e.m.material) mats.push(e.m.material); e.m.traverse&&e.m.traverse(o=>{ if(o.material&&o.material!==e.m.material) mats.push(o.material); }); }
      const colors=mats.map(m=>m&&m.color?m.color.getHexString():null).filter(Boolean);
      const isRed=mats.some(m=>m&&m.color&&m.color.r>0.55&&m.color.g<0.34&&m.color.b<0.34);
      if(!mats.length) cls.noMat++; else if(isRed) cls.red++; else cls.other++;
      if(samples.length<6) samples.push({t:e.type, colors:colors.slice(0,3), isRed});
    }
    res.push({level:lv, ents:ents.length, cls, samples});
  }
  return res; });
console.log(JSON.stringify(probe,null,1));
await b.close(); srv.close(); process.exit(0);
