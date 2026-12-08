import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=6700+Math.floor(Math.random()*90), ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const T0=Date.now(),log=m=>console.log(((Date.now()-T0)/1000).toFixed(1)+'s '+m);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:412,height:915,deviceScaleFactor:1,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g&&window.__avatar&&window.__avatar.ready,{timeout:150000}); log('ready');
await pg.evaluate(()=>{ window.__startLevel(1); window.__g.advance(140); });
await new Promise(r=>setTimeout(r,2500));
const rows=[];
for(const d of [166,168,170,172,174]){
  const info=await pg.evaluate((d)=>{
    const S=window.__g.S; const step=d-S.s; if(step>0) window.__g.advance(step);
    const c=window.__g.renderer.domElement;
    window.__silhouetteMask(); window.__composer.render();
    const off=document.createElement('canvas'); off.width=c.width; off.height=c.height;
    const g2=off.getContext('2d'); g2.drawImage(c,0,0);
    const x0=Math.floor(c.width*0.30), x1=Math.floor(c.width*0.70), y0=Math.floor(c.height*0.60), y1=Math.floor(c.height*0.97);
    const px=g2.getImageData(x0,y0,x1-x0,y1-y0).data;
    let mx=0, cnt=0, sum=0, n=0;
    for(let i=0;i<px.length;i+=4){ const L=(0.2126*px[i]+0.7152*px[i+1]+0.0722*px[i+2])/255; if(L>mx)mx=L; if(L>0.85)cnt++; sum+=L; n++; }
    return {s:+S.s.toFixed(1), spd:+S.speed.toFixed(1), max:+mx.toFixed(3), bright:cnt, mean:+(sum/n).toFixed(3), url:c.toDataURL('image/jpeg',0.9)};
  },d);
  fs.writeFileSync('/downloads/shots/disc-'+d+'.jpg', Buffer.from(info.url.split(',')[1],'base64'));
  rows.push({d, s:info.s, spd:info.spd, max:info.max, bright:info.bright, mean:info.mean});
}
console.log(JSON.stringify(rows));
await b.close(); srv.close(); process.exit(0);
