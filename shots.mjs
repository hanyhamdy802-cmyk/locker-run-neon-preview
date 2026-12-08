import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=6500+Math.floor(Math.random()*90), ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const T0=Date.now(),log=m=>console.log(((Date.now()-T0)/1000).toFixed(1)+'s '+m);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:412,height:915,deviceScaleFactor:1,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g&&window.__avatar&&window.__avatar.ready,{timeout:150000}); log('ready');
for(const [lv,d,out] of [[1,41,'/downloads/shots/L1-41-new.jpg'],[5,8069,'/downloads/shots/L5-69-new-full.jpg']]){
  await pg.evaluate((lv,d)=>{ window.__startLevel(lv); window.__g.advance(Math.max(0,d-25)); },lv,d);
  await new Promise(r=>setTimeout(r,2600));
  const info=await pg.evaluate(()=>{ const S=window.__g.S,c=window.__g.renderer.domElement;
    window.__silhouetteMask(); window.__composer.render();
    return {durl:c.toDataURL('image/jpeg',0.9), s:+S.s.toFixed(1), spd:+S.speed.toFixed(1), rate:+(window.__runRate||0).toFixed(2), w:c.width, h:c.height}; });
  fs.writeFileSync(out, Buffer.from(info.durl.split(',')[1],'base64'));
  log('wrote '+out+' '+JSON.stringify({s:info.s,spd:info.spd,rate:info.rate,w:info.w,h:info.h}));
}
await b.close(); srv.close(); process.exit(0);
