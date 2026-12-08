import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const FOV = +(process.argv[2]||82), PORT = 4300 + Math.round(FOV);
const ROOT = path.resolve('dist');
const MIME = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.bin':'application/octet-stream'};
const srv = http.createServer((q,r)=>{ let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p+='index.html'; if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');} r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'}); fs.createReadStream(p).pipe(r); }).listen(PORT);
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome', headless:'new', args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--window-size=390,844']});
const pg = await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,140)));
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction('window.__g && window.__g.startRun',{timeout:60000});
await pg.evaluate(()=>{ window.__g.startRun(777,80); });
await new Promise(r=>setTimeout(r,2800));
const out = await pg.evaluate(async (FOV)=>{
  const g=window.__g, cam=g.camera, THREE=window.__THREE;
  let PIN=FOV; Object.defineProperty(cam,'fov',{get:()=>PIN,set:()=>{}}); cam.updateProjectionMatrix();
  const W=innerWidth,H=innerHeight;
  const f=new THREE.Vector3(); cam.getWorldDirection(f); f.y=0; f.normalize();
  const p=g.playerRef(); const P=p.position;
  const ground=(d)=>new THREE.Vector3(P.x+f.x*d, P.y-1.0, P.z+f.z*d);
  const inFrame=(v)=>{const s=v.clone().project(cam);return s.z<1&&Math.abs(s.x)<=1&&s.y>=-1&&s.y<=1;};
  const visD=()=>{let v=0;for(let d=5;d<420;d+=1){if(inFrame(ground(d)))v=d;else if(d>25)break;}return v;};
  // furthest obstacle in frame (pooled obstacle meshes live in the chunk groups)
  const obsD=()=>{let best=0;for(const c of g.chunksRef()){c.grp.traverse(o=>{if(!o.userData||!o.userData.pool)return;const q=new THREE.Vector3();o.getWorldPosition(q);const dd=q.distanceTo(P);if(dd<6||dd>400)return;if(inFrame(q)&&dd>best)best=dd;});}return best;};
  const near=()=>{const L=[];for(const c of g.chunksRef()){c.grp.traverse(o=>{if(!o.isMesh||!o.geometry)return;const q=new THREE.Vector3();o.getWorldPosition(q);const dd=q.distanceTo(P);if(dd>7)return;o.geometry.computeBoundingSphere();const r=o.geometry.boundingSphere?o.geometry.boundingSphere.radius*Math.max(o.scale.x,o.scale.z):0;if(r<0.6)return;L.push({n:(o.name||'?').slice(0,18),r:+r.toFixed(2),y:+(q.y-P.y).toFixed(2),d:+dd.toFixed(1),col:o.material&&o.material.color?'#'+o.material.color.getHexString():'',op:o.material?(o.material.opacity??1):null});});}return L.sort((a,b)=>b.r-a.r).slice(0,8);};
  const samp=[],osamp=[];
  for(let k=0;k<3;k++){
    const s0=P.clone(); const t0=performance.now();
    await new Promise(r=>setTimeout(r,500));
    const dt=(performance.now()-t0)/1000; const spd=P.distanceTo(s0)/dt;
    samp.push({vis:visD(),spd:+spd.toFixed(2)}); osamp.push(obsD());
  }
  const mv=samp.reduce((a,b)=>a+b.vis,0)/3, ms=samp.reduce((a,b)=>a+b.spd,0)/3;
  return {fov:PIN, visM:+mv.toFixed(1), spd:+ms.toFixed(2), cross:+(mv/ms).toFixed(2), obsM:+Math.max(...osamp).toFixed(1), near:near(), errs:[]};
}, FOV);
out.errs = errs;
await pg.screenshot({path:'/downloads/fov'+FOV+'.png'});
console.log(JSON.stringify(out));
await b.close(); srv.close();
