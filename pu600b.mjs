import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5250, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,2000));
const info=await pg.evaluate((dist)=>{
  const g=window.__g,S=g.S,T=window.__THREE; g.startRun(10101); S.invul=99999; S.pu.magnet=0;
  g.advance(4); S.y=0; S.lane=0; S.lx0=0; S.lt=9; S.x=0;
  const kinds=[['shield',-1],['magnet',0],['speed',1]];
  const out=[];
  for(const [k,lane] of kinds){
    const m=window.__makePU(k); const f=g.sample(dist); const pos=f.p.clone().addScaledVector(f.R,lane*2.4).addScaledVector(f.U,1.2);
    m.position.copy(pos); m.scale.setScalar(1); g.scene.add(m);
    const e={type:'pu',kind:k,s:dist,lane,m,alive:true,probe:true}; g.entities().push(e);
    out.push({k,lane,m});
  }
  for(let i=0;i<4;i++){ S.pu.magnet=0; g.upd(1/60); }
  g.render();
  const res=[];
  for(const {k,lane,m} of out){
    const box=new T.Box3().setFromObject(m); const sph=box.getBoundingSphere(new T.Sphere());
    const cam=g.camera, c=sph.center.clone(), v=c.clone().project(cam);
    const right=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0).multiplyScalar(sph.radius);
    const upv=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,1).multiplyScalar(sph.radius);
    const p2=c.clone().add(right).project(cam), p3=c.clone().add(upv).project(cam);
    const sx=(v.x*.5+.5)*window.innerWidth, sy=(-v.y*.5+.5)*window.innerHeight;
    res.push({kind:k, lane, s:dist, distM:+c.distanceTo(cam.position).toFixed(1),
      coreRadiusCSS:+((Math.abs(p2.x-v.x)*window.innerWidth/2)).toFixed(2),
      coreRadiusCSSy:+((Math.abs(p3.y-v.y)*window.innerHeight/2)).toFixed(2),
      diameterDevicePx:+(Math.abs(p2.x-v.x)*window.innerWidth).toFixed(1),
      screenX:+sx.toFixed(0), screenY:+sy.toFixed(0), dpr:window.devicePixelRatio,
      meshRadiusM:+sph.radius.toFixed(2), inFrustum: Math.abs(v.x)<1&&Math.abs(v.y)<1&&v.z<1});
  }
  return res;
},600);
for(const r of info) console.log('M600',JSON.stringify(r));
await pg.screenshot({path:'/downloads/pu600-frame.png'});
// pixel check around each projected centre, tolerance on the pickup's own colour
const px=await pg.evaluate((info)=>{
  const g=window.__g; const cv=g.renderer.domElement; const gl=cv.getContext('webgl2')||cv.getContext('webgl');
  return info.map(r=>{
    const W=cv.width,H=cv.height, x=Math.round(r.screenX*r.dpr), y=Math.round(r.screenY*r.dpr), R=26;
    const buf=new Uint8Array(R*2*R*2*4);
    gl.readPixels(Math.max(0,x-R),Math.max(0,H-y-R),R*2,R*2,gl.RGBA,gl.UNSIGNED_BYTE,buf);
    let bright=0,maxv=0;
    for(let i=0;i<buf.length;i+=4){ const m=Math.max(buf[i],buf[i+1],buf[i+2]); if(m>maxv)maxv=m; if(m>70)bright++; }
    return {kind:r.kind, windowPx:R*2*R*2, brightPx:bright, maxChannel:maxv, centre:[x,y], canvas:[W,H]};
  });
},info);
for(const p of px) console.log('PIX',JSON.stringify(p));
await b.close(); srv.close(); process.exit(0);
