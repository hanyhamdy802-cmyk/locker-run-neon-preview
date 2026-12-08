import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5248, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,2000));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,T=window.__THREE; g.startRun(10101); S.invul=99999;
  const found={};
  for(let s=0;s<9000 && Object.keys(found).length<3;s+=20){ g.advance(s); for(const e of g.entities()) if(e.type==='pu'&&!found[e.kind]) found[e.kind]={s:e.s,lane:e.lane}; }
  const res=[];
  const measure=(kind,back)=>{
    const t=found[kind]; if(!t) return {kind,back,err:'no pickup of this kind on the track'};
    g.advance(Math.max(0,t.s-back)); g.ensure(t.s+80); S.y=0; S.invul=99999;
    S.lane=t.lane; S.lx0=t.lane*2.4; S.lt=9; S.x=t.lane*2.4;
    for(let i=0;i<3;i++) g.upd(1/60);
    const live=g.entities().find(e=>e.type==='pu'&&e.kind===kind&&Math.abs(e.s-t.s)<3);
    if(!live) return {kind,back,err:'not live after positioning', s:Math.round(t.s)};
    const box=new T.Box3().setFromObject(live.m); const sph=box.getBoundingSphere(new T.Sphere());
    const cam=g.camera, c=sph.center.clone(), v=c.clone().project(cam);
    const right=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0).multiplyScalar(sph.radius);
    const upv=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,1).multiplyScalar(sph.radius);
    const p2=c.clone().add(right).project(cam), p3=c.clone().add(upv).project(cam);
    return {kind,back, s:Math.round(live.s), lane:live.lane, distM:+c.distanceTo(cam.position).toFixed(1),
      radiusCSSx:+(Math.abs(p2.x-v.x)*window.innerWidth/2).toFixed(2), radiusCSSy:+(Math.abs(p3.y-v.y)*window.innerHeight/2).toFixed(2),
      diameterDevicePx:+(Math.abs(p2.x-v.x)*window.innerWidth).toFixed(1), dpr:window.devicePixelRatio, sphereR:+sph.radius.toFixed(2)};
  };
  for(const k of ['shield','magnet','speed']) res.push(measure(k,600));
  for(const k of ['shield','magnet','speed']) res.push(measure(k,60));
  return {found, res};
});
console.log('FOUND',JSON.stringify(out.found));
for(const r of out.res) console.log('M',JSON.stringify(r));
await b.close(); srv.close(); process.exit(0);
