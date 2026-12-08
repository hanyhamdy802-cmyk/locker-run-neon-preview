import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5205, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3000));
const out=await pg.evaluate(()=>{
  const g=window.__g, res=[];
  const LVSTART=[0,1000,2500,5000,8000,12000];
  for (let i=0;i<6;i++){
    const start=LVSTART[i], end=(i<5?LVSTART[i+1]:LVSTART[5]+2000);
    const span=Math.min(2000, end-start);
    window.__startLevel(i+1);
    window.__collectOn=true; window.__collectMap=new Map();
    for (let s=start; s<=start+span; s+=4) g.advance(s);
    const ents=[...window.__collectMap.values()];
    window.__collectOn=false;
    const hz=ents.filter(e=>e.type!=='coin'&&e.type!=='pu');
    const byType={}; hz.forEach(e=>byType[e.type]=(byType[e.type]||0)+1);
    const spd=[29.0,35.5,43.0,51.5,62.0,72.5][i];
    const gaps=[[70,52,42],[48,40,34],[40,34,30],[40,31,28],[40,35,31],[42,38,36]][i];
    const ss=hz.map(e=>e.s).sort((a,b)=>a-b);
    const sp=[]; for(let k=1;k<ss.length;k++){ const d=ss[k]-ss[k-1]; if(d>0.5) sp.push(d); }
    sp.sort((a,b)=>a-b);
    const spd0=[29.0,35.5,43.0,51.5,62.0,72.5][i];
    res.push({level:i+1, minSpace: sp.length? +sp[0].toFixed(1):null, p10Space: sp.length? +sp[Math.floor(sp.length*0.1)].toFixed(1):null, medSpace: sp.length? +sp[Math.floor(sp.length/2)].toFixed(1):null, minWarn: sp.length? +(sp[0]/spd0).toFixed(3):null, medWarn: sp.length? +(sp[Math.floor(sp.length/2)]/spd0).toFixed(3):null, span, hazards:hz.length, per100:+(hz.length/span*100).toFixed(2), byType,
      minGap:gaps[2], warnLast:+(gaps[2]/spd).toFixed(3), midGap:gaps[1], warnMid:+(gaps[1]/spd).toFixed(3),
      firstGap:gaps[0], warnFirst:+(gaps[0]/spd).toFixed(3), speedTop:spd, coins:ents.filter(e=>e.type==='coin').length, pu:ents.filter(e=>e.type==='pu').length});
  }
  return res;
});
console.log(JSON.stringify(out,null,1));
await b.close(); srv.close(); process.exit(0);
