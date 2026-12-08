import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const s=http.createServer((q,r)=>{const p=path.join('dist',q.url==='/'?'index.html':q.url.split('?')[0]);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(4178);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:390,height:780});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4178/',{waitUntil:'load'});await pg.waitForFunction(()=>window.__rider,{timeout:60000});
await pg.evaluate(()=>{const g=window.__g;g.startRun(777,0);g.S.run=true;document.getElementById('hud').classList.remove('hidden');});
let n=0;
for(let k=0;k<1;k++){
 const info=await pg.evaluate(()=>{const g=window.__g,S=g.S;let c=0;for(let f=0;f<60*40;f++){S.invul=999;g.upd(1/60);if(f>60*3){const near=g.entities().filter(e=>e.type==='block'&&e.s-S.s>8&&e.s-S.s<40).length;if(near>=2&&f%30===0){c=near;break}}}
 let R=g.camera;while(R.parent)R=R.parent;R.traverse(o=>{if(o.geometry&&o.geometry.type==='SphereGeometry'&&o.geometry.parameters.radius>1.2)o.visible=false});S.invul=0;g.upd(0.0001);g.render();return {s:Math.round(S.s),near:c}});
 await pg.screenshot({path:'/tmp/o'+k+'.png'});console.log(k,JSON.stringify(info));
}
console.log(errs);await b.close();s.close();
