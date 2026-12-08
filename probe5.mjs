import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5120, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
await new Promise(r=>setTimeout(r,5000));
const r=await pg.evaluate(()=>{ try{
  const g=window.__g, S=g.S; g.renderer.setSize(120,240,false);
  g.startRun(777,10); for(let i=0;i<40;i++){ S.invul=999; g.step(1/60); }
  const pl=g.playerRef(); const out={};
  const kids=[]; pl.children.forEach(c=>kids.push({n:c.name||c.type, y:+c.position.y.toFixed(4), vis:c.visible, kids:c.children.length}));
  out.playerKids=kids;
  const av=pl.children.find(c=>c.scale.x>1.2)||pl.children[0];
  out.avatarScale=av?+av.scale.x.toFixed(3):null;
  let sk=0, meshes=0; av.traverse(o=>{ if(o.isSkinnedMesh) sk++; if(o.isMesh) meshes++; }); out.skinned=sk; out.meshes=meshes;
  const lean=av.children.find(c=>c.type==='Group'&&c.children.some(k=>k.type==='Group'||k.isSkinnedMesh||k.name));
  out.avatarKids=av.children.map(c=>({n:c.name||c.type,y:+c.position.y.toFixed(4),z:+c.position.z.toFixed(4)}));
  /* lowest world vertex of the character vs the board top */
  let low=Infinity; const v=new window.__THREE.Vector3();
  av.traverse(o=>{ if(o.isMesh){ if(o.isSkinnedMesh&&o.computeBoundingBox){ o.computeBoundingBox(); const bb=o.boundingBox; if(bb){ for(const cx of [bb.min.x,bb.max.x]) for(const cz of [bb.min.z,bb.max.z]){ v.set(cx,bb.min.y,cz); o.localToWorld(v); if(v.y<low) low=v.y; } } } else { const b=new window.__THREE.Box3().setFromObject(o); if(b.min.y<low) low=b.min.y; } } });
  out.charMinY=+low.toFixed(4); out.playerY=+pl.position.y.toFixed(4);
  const leanG=av.children.find(c=>Math.abs(c.position.z)>0.005);
  out.leanY=leanG?+leanG.position.y.toFixed(4):null;
  out.deckLock=window.__deckLock||null;
  out.deckTopWorld=+(pl.position.y+0.156).toFixed(4);
  return out; }catch(e){ return {err:String(e).slice(0,200)}; } });
console.log(JSON.stringify(r).slice(0,1000));
await b.close(); srv.close(); process.exit(0);
