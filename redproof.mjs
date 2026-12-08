import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5213, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3000));
const out=await pg.evaluate(()=>{ const g=window.__g, res=[];
  const LVSTART=[0,1000,2500,5000,8000,12000];
  const isRedM=(m)=>!!(m&&m.color&&m.color.r>0.55&&m.color.g<0.34&&m.color.b<0.34);
  for(let i=0;i<6;i++){
    window.__startLevel(i+1);
    const S=g.S; S.invul=0; S.pu.shield=0; S.boostT=0; S.hits=0; S.over=false; S.paused=false;
    // walk forward until a red hazard is in range
    let found=null, n=0;
    while(!found && n++<40000){
      g.upd(1/60);
      if (S.over) break;
      const es=g.chunksRef().flatMap(c=>c.ents).filter(e=>!(e.type==='coin'||e.type==='pu'));
      for(const e of es){ if (e.s > S.s + 2 && e.s < S.s + 60) { const ms=[]; if(e.m){ if(e.m.material) ms.push(e.m.material); e.m.traverse&&e.m.traverse(o=>{ if(o.material&&o.material!==e.m.material) ms.push(o.material); }); } if (ms.some(isRedM)) { found=e; break; } } }
    }
    if(!found){ res.push({level:i+1, found:false, s:+S.s.toFixed(0), over:S.over}); continue; }
    // drive into it: same lane, straight at it
    S.invul=0; S.hits=0; S.over=false;
    let k=0, died=false, overS=null;
    while(k++<2000){ S.lane = found.lane; S.x = found.lane * 2.4; g.upd(1/60); if(S.over){ died=true; overS=+S.s.toFixed(1); break; } if (S.s > found.s + 4) break; }
    const mats=[]; if(found.m){ if(found.m.material) mats.push(found.m.material); found.m.traverse&&found.m.traverse(o=>{ if(o.material&&o.material!==found.m.material) mats.push(o.material); }); }
    res.push({level:i+1, found:true, type:found.type, hazardS:+found.s.toFixed(1), lane:found.lane, colors:mats.filter(m=>m&&m.color).map(m=>m.color.getHexString()).slice(0,3), died, overS, hits:S.hits||0});
  }
  return res; });
console.log(JSON.stringify(out,null,1));
await b.close(); srv.close(); process.exit(0);
