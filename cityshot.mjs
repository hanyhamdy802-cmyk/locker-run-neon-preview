import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5010+(+process.argv[3]||0), ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const LV=[0,1000,2500,5000,8000,12000];
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
const out=[];
for(const li of (process.argv[2]||'0').split(',').map(Number)){
  const r=await pg.evaluate((li,a)=>{
    const g=window.__g,S=g.S; g.renderer.setSize(150,300,false);
    g.startRun(777,a+10); let n=0; while(S.s<a+70 && n++<600){ S.invul=999; S.pu.shield=0; S.boostT=0; g.step(0.25); }
    for(let i=0;i<30;i++){ S.invul=999; g.step(1/60); }
    g.renderer.setSize(390,844,false); for(let i=0;i<4;i++){ S.invul=999; g.step(1/60); }
    g.renderer.render(g.scene,g.camera);
    return {lvl:li+1, city:window.__city?window.__city():null, env:window.__cityEnv||null, s:+S.s.toFixed(1),
            png:g.renderer.domElement.toDataURL('image/png')};
  },li,LV[li]);
  fs.writeFileSync('/downloads/city-L'+r.lvl+'.png', Buffer.from(r.png.split(',')[1],'base64')); delete r.png;
  out.push(r);
}
console.log(JSON.stringify({out,errs}).slice(0,1800));
await b.close(); srv.close(); process.exit(0);
