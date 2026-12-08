import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5215, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,120)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3000));
const out=await pg.evaluate(()=>{ const g=window.__g, res=[];
  for(let i=0;i<6;i++){
    window.__startLevel(i+1); const S=g.S;
    const run=(want)=>{ // want: true = lethal car, false = non-lethal car
      S.invul=0; S.pu.shield=0; S.boostT=0; S.hits=0; S.over=false; S.run=true; S.paused=false;
      let target=null,n=0;
      while(!target && n++<40000){
        g.upd(1/60); if(S.over) break;
        const es=g.chunksRef().flatMap(c=>c.ents).filter(e=>e.type==='block'&&!e.dead);
        for(const e of es){ if (!!e.lethal===want && e.s > S.s+3 && e.s < S.s+80) { target=e; break; } }
      }
      if(!target) return {found:false, s:+S.s.toFixed(0)};
      S.hits=0; S.over=false; S.invul=0;
      let k=0;
      while(k++<3000){ S.lane=target.lane; S.x=target.lane*2.4; g.upd(1/60); if(S.over) return {found:true, died:true, type:target.type, lethal:!!target.lethal, hits:S.hits||0, at:+S.s.toFixed(0)}; if (S.s>target.s+6) break; }
      return {found:true, died:false, type:target.type, lethal:!!target.lethal, hits:S.hits||0, at:+S.s.toFixed(0)};
    };
    const red=run(true); const plain=run(false);
    res.push({level:i+1, red, plain});
  }
  return res; });
console.log(JSON.stringify(out,null,1));
console.log('ERRS', JSON.stringify(errs.slice(0,3)));
await b.close(); srv.close(); process.exit(0);
