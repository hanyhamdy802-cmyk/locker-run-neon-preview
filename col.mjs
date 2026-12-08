import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4215);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:1});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4215/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S,T=window.__THREE;g.startRun(4321,100);S.invul=0;S.pu.shield=0;S.boostT=0;
 for(const ch of g.chunksRef())for(const e of ch.ents){if(e.type!=='coin'&&e.m){e.m.visible=false;e.s=-9999}}g.entities().length=0;
 const gl=g.renderer.getContext(),W=gl.drawingBufferWidth,H=gl.drawingBufferHeight;const px=new Uint8Array(4);const out=[];
 for(let v=0;v<6;v++){const o=g.OB.make(v);const f=g.sample(S.s+9);const p=f.p.clone().addScaledVector(f.R,0);o.m.position.copy(p);
  const m=new T.Matrix4().makeBasis(f.R,f.U,f.F.clone().negate());o.m.quaternion.setFromRotationMatrix(m);g.scene.add(o.m);g.scene.updateMatrixWorld(true);
  // largest mesh = body
  let best=null,bv=-1;o.m.traverse(q=>{if(q.isMesh&&q.geometry){q.geometry.computeBoundingBox();const bb=q.geometry.boundingBox;const vol=(bb.max.x-bb.min.x)*(bb.max.y-bb.min.y)*(bb.max.z-bb.min.z);if(vol>bv){bv=vol;best=q}}});
  const wp=new T.Vector3();best.getWorldPosition(wp);wp.y+=bv>0? .05:0;
  g.render();
  // sample 3x3 around the projected body centre
  const sp=wp.clone().project(g.camera);const sx=Math.round((sp.x*.5+.5)*W),sy=Math.round((-sp.y*.5+.5)*H);
  let rr=0,gg=0,bb2=0,n=0;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){gl.readPixels(sx+dx,sy+dy,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);rr+=px[0];gg+=px[1];bb2+=px[2];n++}
  const code=best.material.color;const hex='#'+code.getHexString();
  out.push({type:v,code:hex,screen:'#'+[rr,gg,bb2].map(x=>Math.round(x/n).toString(16).padStart(2,'0')).join(''),at:[sx,sy]});
  g.scene.remove(o.m)}
 return out});
console.log(JSON.stringify(r));console.log('ERRS'+JSON.stringify(errs));await b.close();srv.close();
