import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5094, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const HIDE="const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');";
async function page(){ const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
  pg.on('pageerror',e=>console.log('ERR',String(e).slice(0,200)));
  await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'}); await pg.waitForFunction(()=>window.__g,{timeout:40000});
  await new Promise(r=>setTimeout(r,6000)); return pg; }
async function shoot(pg,name){ await pg.evaluate(()=>{ if(window.__composer){window.__composer.render();}else{window.__g.renderer.render(window.__g.scene,window.__g.camera);} }); await pg.screenshot({path:'/downloads/'+name}); }
for (const [tag,at] of [['L3',2600],['L4',5100],['L5',8100]]) {
  const pg=await page();
  const st=await pg.evaluate(({HIDE,at})=>{ const g=window.__g,S=g.S; g.startRun(777,0); g.advance(at); for(let i=0;i<260;i++){ S.invul=999; g.upd(1/60);}
    eval(HIDE); return {s:+S.s.toFixed(0), v:+S.speed.toFixed(1), lv:S.level+1}; },{HIDE,at});
  await shoot(pg,'lr-neon-L51-'+tag+'.png');
  console.log(tag,JSON.stringify(st)); await pg.close(); }
await b.close(); srv.close(); process.exit(0);
