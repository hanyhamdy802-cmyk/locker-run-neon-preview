import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=6300+Math.floor(Math.random()*90), ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const [lvA,distA,outA]=process.argv.slice(2); const lv=+lvA,dist=+distA,out=outA;
const T0=Date.now(),log=m=>console.log(((Date.now()-T0)/1000).toFixed(1)+'s '+m);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:412,height:915,deviceScaleFactor:1,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g&&window.__avatar&&window.__avatar.ready,{timeout:150000}); log('ready');
await pg.evaluate((lv,d)=>{ window.__startLevel(lv); window.__g.advance(Math.max(0,d-25)); },lv,dist);
await new Promise(r=>setTimeout(r,3000));
const info=await pg.evaluate(()=>{
  const S=window.__g.S, R=window.__g.renderer, c=R.domElement;
  window.__silhouetteMask(); window.__composer.render();
  const c2=document.createElement('canvas'); c2.width=Math.round(c.width/2); c2.height=Math.round(c.height/2);
  const g2=c2.getContext('2d'); g2.drawImage(c,0,0,c2.width,c2.height);
  const d=g2.getImageData(0,0,c2.width,c2.height).data; let s=0,mx=0;
  for(let i=0;i<d.length;i+=4){const l=(0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2])/255;s+=l;if(l>mx)mx=l;}
  return {durl:c2.toDataURL('image/jpeg',0.8), s:+S.s.toFixed(1), spd:+S.speed.toFixed(1), rate:+(window.__runRate||0).toFixed(2), mean:+(s/(d.length/4)).toFixed(4), max:+mx.toFixed(4)};
});
fs.writeFileSync(out, Buffer.from(info.durl.split(',')[1],'base64')); log('wrote '+out+' '+JSON.stringify({s:info.s,spd:info.spd,rate:info.rate,mean:info.mean,max:info.max}));
await b.close(); srv.close(); process.exit(0);
