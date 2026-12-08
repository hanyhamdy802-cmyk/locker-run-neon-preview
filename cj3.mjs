import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4207);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:1});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4207/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
// A: clean jump, no shield, no obstacles
await pg.evaluate(()=>{const g=window.__g,S=g.S;g.startRun(4321,100);S.invul=0;S.pu.shield=0;S.boostT=0;
 for(const ch of g.chunksRef())for(const e of ch.ents){if(e.type!=='coin'&&e.m){e.m.visible=false;e.s=-9999}}g.entities().length=0;for(let i=0;i<6;i++)g.step(1/60);
 g.act.jump();for(let i=0;i<18;i++)g.step(1/60);window.__y=S.y});
console.log('jump y',await pg.evaluate(()=>window.__y));
await pg.screenshot({path:'/downloads/q-jump3.png'});
// B: obstacles at 8..22 m, colour sample
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S,T=window.__THREE;g.startRun(4321,100);S.invul=0;S.pu.shield=0;S.boostT=0;
 for(const ch of g.chunksRef())for(const e of ch.ents){if(e.type!=='coin'&&e.m){e.m.visible=false;e.s=-9999}}g.entities().length=0;
 const spec=[[0,-1,9],[2,0,9],[3,1,9],[4,-1,17],[5,0,17],[1,1,17]];const made=[];
 for(const [v,lane,d] of spec){const o=g.OB.make(v);const f=g.sample(S.s+d);const p=f.p.clone().addScaledVector(f.R,lane*2.4);o.m.position.copy(p);const m=new T.Matrix4().makeBasis(f.R,f.U,f.F.clone().negate());o.m.quaternion.setFromRotationMatrix(m);g.scene.add(o.m);made.push([v,o.m])}
 for(let i=0;i<3;i++)g.render();
 const gl=g.renderer.getContext(),W=gl.drawingBufferWidth,H=gl.drawingBufferHeight;const px=new Uint8Array(4);const out=[];
 for(const [v,m] of made){const wp=new T.Vector3();m.getWorldPosition(wp);wp.y+=.7;const sp=wp.clone().project(g.camera);const sx=Math.round((sp.x*.5+.5)*W),sy=Math.round((-sp.y*.5+.5)*H);
  gl.readPixels(sx,sy,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
  // code colour of the dominant material
  let best=null;m.traverse(o=>{if(o.isMesh&&o.material&&o.material.color&&o.geometry){const c=o.material.color;if(!best||o.material.emissiveIntensity===undefined||c.getHex()!==0)best=o.material}});
  out.push({type:v,sx,sy,screen:'#'+[px[0],px[1],px[2]].map(x=>x.toString(16).padStart(2,'0')).join(''),code:best?'#'+best.color.getHexString():'?'})}
 window.__cm=out;return out});
console.log(JSON.stringify(r));
await pg.screenshot({path:'/downloads/q-obs-near.png'});
console.log('errs',JSON.stringify(errs));await b.close();srv.close();
