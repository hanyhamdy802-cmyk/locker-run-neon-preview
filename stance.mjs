import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const PORT=4401, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.bin':'application/octet-stream'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--window-size=390,844']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,160)));
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction('window.__g && window.__g.startRun && window.__rider',{timeout:60000});
await pg.evaluate(()=>{ window.__g.startRun(777,80); });
await pg.waitForFunction('window.__g.S && window.__g.S.speed>=13.9',{timeout:60000});
const out = await pg.evaluate(()=>{
  const g=window.__g, THREE=window.__THREE; g.S.paused=true;
  const m=window.__rider.charLean.children[0];
  const find=n=>{let b=null;m.traverse(o=>{if(o.isBone&&o.name.endsWith(n))b=o;});return b;};
  const B={lu:find('LeftUpLeg'),ll:find('LeftLeg'),lf:find('LeftFoot'),lt:find('LeftToeBase'),ru:find('RightUpLeg'),rl:find('RightLeg'),rf:find('RightFoot'),rt:find('RightToeBase')};
  const rest={}; for(const k in B) if(B[k]) rest[k]=B[k].quaternion.clone();
  const q=new THREE.Quaternion(), e=new THREE.Euler();
  const set=(k,x,y,z)=>{ if(!B[k])return; B[k].quaternion.copy(rest[k]).multiply(q.setFromEuler(e.set(x,y,z))); };
  const wy=k=>{ const v=B[k].getWorldPosition(new THREE.Vector3()); return v.y; };
  const wpos=k=>B[k].getWorldPosition(new THREE.Vector3());
  const meas=()=>{ m.updateMatrixWorld(true); return {lf:+wy('lf').toFixed(4),rf:+wy('rf').toFixed(4),lt:+wy('lt').toFixed(4),rt:+wy('rt').toFixed(4)}; };
  const base=meas();
  const P=g.playerRef(); const f=new THREE.Vector3(); g.camera.getWorldDirection(f); f.y=0; f.normalize();
  const fz=k=>{ const v=wpos(k).sub(P.position); return +(v.x*f.x+v.z*f.z).toFixed(3); };
  const baseZ={lf:fz('lf'),rf:fz('rf')};
  const hi = base.lf>base.rf ? 'l' : 'r';
  const legs={l:{u:'lu',s:'ll',f:'lf',t:'lt'},r:{u:'ru',s:'rl',f:'rf',t:'rt'}}[hi];
  const ref={l:{f:'rf',t:'rt'},r:{f:'lf',t:'lt'}}[hi];
  let best={c:1e9,a:0,b:0,d:0};
  for(let a=-.7;a<=.71;a+=.1) for(let bb=-.9;bb<=.91;bb+=.1) for(let dd=-.9;dd<=.91;dd+=.1){
    set(legs.u,a,0,0); set(legs.s,bb,0,0); set(legs.f,dd,0,0);
    const mm=meas(); const sole=Math.abs(mm[legs.f]-mm[ref.f]); const flat=Math.abs(mm[legs.t]-mm[legs.f]);
    const c=sole+0.55*flat+0.02*(Math.abs(a)+Math.abs(bb)*.5);
    if(c<best.c) best={c:+c.toFixed(4),a:+a.toFixed(2),b:+bb.toFixed(2),d:+dd.toFixed(2)};
  }
  set(legs.u,best.a,0,0); set(legs.s,best.b,0,0); set(legs.f,best.d,0,0);
  const after=meas();
  for(const k in B) if(B[k]) B[k].quaternion.copy(rest[k]); m.updateMatrixWorld(true);
  return {base:{...base,dl:+(base.lf-base.rf).toFixed(4)},baseZ,hi,legs,best,after:{...after,dl:+(after.lf-after.rf).toFixed(4)}};
});
console.log(JSON.stringify({out,errs}));
await pg.evaluate((best,legs)=>{
  const THREE=window.__THREE; const m=window.__rider.charLean.children[0];
  const find=n=>{let b=null;m.traverse(o=>{if(o.isBone&&o.name.endsWith(n))b=o;});return b;};
  const q=new THREE.Quaternion(), e=new THREE.Euler();
  const ap=(n,x)=>{const b=find(n); if(b) b.quaternion.multiply(q.setFromEuler(e.set(x,0,0)));};
  ap(legs.u,best.a); ap(legs.s,best.b); ap(legs.f,best.d); m.updateMatrixWorld(true);
  const R2=window.__rider; let lo=1e9; const P=window.__g.playerRef();
  for(const f of R2.feet){ const v=f.getWorldPosition(new THREE.Vector3()); const ly=P.worldToLocal(v.clone()).y; if(ly<lo) lo=ly; }
  R2.board.position.y = lo + .02/R2.RIDER_SCALE - R2.DECK_TOP;
}, out.best, out.legs);
await new Promise(r=>setTimeout(r,300));
await pg.screenshot({path:'/downloads/stance-probe.png'});
await b.close(); srv.close();
