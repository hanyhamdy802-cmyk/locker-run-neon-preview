import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5225, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,2000));
async function attempt(L,want){
  const setup=await pg.evaluate((L,want)=>{
    const g=window.__g; window.__startLevel(L); const S=g.S; S.paused=false; S.invul=99999; S.hits=0; S.over=false; S.overT=0;
    S.pu={shield:0,magnet:0,speed:0}; S.boostT=0;
    for(const off of [120,300,520,760,1000,1300]){
      g.advance(off); S.pu={shield:0,magnet:0,speed:0}; S.boostT=0;
      const live=g.entities().filter(x=>x.type==='block');
      const ahead=live.filter(e=>e.s>S.s+32&&e.s<S.s+130&&!!e.lethal===!!want);
      for(const e of ahead){
        const blocker=live.some(o=>o.lane===e.lane&&o.s>e.s-40&&o.s<e.s-1);
        if(blocker) continue;
        g.advance(e.s-34); S.lane=e.lane; S.lx0=e.lane*2.4; S.lt=9; S.x=e.lane*2.4; S.y=0; S.vy=0;
        S.invul=0; S.hits=0; S.over=false; S.overT=0; S.pu={shield:0,magnet:0,speed:0}; S.boostT=0;
        window.__T={tgtS:e.s, lane:e.lane, lethal:!!e.lethal, minD:1e9};
        return {ok:1, tgtS:+e.s.toFixed(1), lane:e.lane, lethal:!!e.lethal, startS:+S.s.toFixed(1)};
      }
    }
    return {err:'no live target'};
  },L,want);
  if(setup.err) return {case:`L${L} ${want?'red':'plain'}`, ...setup};
  let shotAt=null;
  for(let f=0;f<320;f++){
    const st=await pg.evaluate(()=>{ const g=window.__g,S=g.S; S.pu={shield:0,magnet:0,speed:0}; S.boostT=0; g.upd(1/60);
      window.__T.minD=Math.min(window.__T.minD,Math.abs(window.__T.tgtS-S.s)); return {hits:S.hits||0,over:!!S.over}; });
    if(st.over||st.hits>0){ shotAt=f; break; }
  }
  const fin=await pg.evaluate(()=>({hits:window.__g.S.hits||0,over:!!window.__g.S.over,minD:+window.__T.minD.toFixed(2)}));
  const png=`/downloads/leth-${want?'red':'plain'}-L${L}.png`; if(shotAt!==null) await pg.screenshot({path:png});
  return {case:`L${L} ${want?'red':'plain'}`, ...setup, ...fin, png:shotAt!==null?png:null};
}
for(const want of [true,false]) for(const L of [1,2,3,4,5,6]) console.log(JSON.stringify(await attempt(L,want)));
await b.close(); srv.close(); process.exit(0);
