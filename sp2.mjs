import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.glb')?'model/gltf-binary':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4213);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:1});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4213/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});await pg.waitForFunction(()=>window.__rider||window.__avatar,{timeout:60000});
const clean=`const g=window.__g,S=g.S;g.startRun(4321,100);S.invul=0;S.pu.shield=0;S.boostT=0;
 for(const ch of g.chunksRef()){ch.grp.traverse(o=>{if(o.isInstancedMesh&&o.material&&o.material.color&&o.material.color.getHex()===0){o.visible=false}});for(const e of ch.ents){if(e.type!=='coin'&&e.m){e.m.visible=false;e.s=-9999}}}g.entities().length=0;for(let i=0;i<6;i++)g.step(1/60);`;
const probe=`(()=>{const g=window.__g,S=g.S;const gl=g.renderer.getContext(),W=gl.drawingBufferWidth,H=gl.drawingBufferHeight;const N=W*H*4;
 const A=new Uint8Array(N),B=new Uint8Array(N);
 g.riderShadow.visible=true;g.render();gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,A);
 g.riderShadow.visible=false;g.render();gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,B);
 g.riderShadow.visible=true;g.render();
 let n=0,maxd=0,minx=1e9,maxx=-1,miny=1e9,maxy=-1;
 for(let i=0;i<N;i+=4){const d=(B[i]+B[i+1]+B[i+2])-(A[i]+A[i+1]+A[i+2]);if(d>2){n++;if(d>maxd)maxd=d;const p=i/4,x=p%W,y=H-1-Math.floor(p/W);if(x<minx)minx=x;if(x>maxx)maxx=x;if(y<miny)miny=y;if(y>maxy)maxy=y}}
 return {y:+S.y.toFixed(2),changedPx:n,maxDarkening:maxd,box:n?[minx,miny,maxx,maxy]:null,scale:+g.riderShadow.scale.x.toFixed(2),op:+g.riderShadow.material.opacity.toFixed(2)}})()`;
await pg.evaluate(`(()=>{${clean}})()`);
const out=[];out.push(await pg.evaluate(probe));
await pg.evaluate(`(()=>{const g=window.__g;g.act.jump()})()`);
for(const n of [6,10,8]){await pg.evaluate(`(()=>{const g=window.__g;for(let i=0;i<${n};i++)g.step(1/60)})()`);out.push(await pg.evaluate(probe))}
console.log(JSON.stringify(out));
await pg.screenshot({path:'/downloads/s-apex.png'});
console.log('ERRS'+JSON.stringify(errs));await b.close();srv.close();
