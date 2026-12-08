import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT=path.resolve('dist'),PORT=6996,RW=206,RH=457,FD='/tmp/lrclip3';
fs.mkdirSync(FD,{recursive:true});
const LIVE='https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/';
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary','.bin':'application/octet-stream','.json':'application/json'};
const srv=http.createServer(async(q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);
 if(u.startsWith('/models/player-parts')){try{const res=await fetch(LIVE.replace(/\/$/,'')+u);const b=Buffer.from(await res.arrayBuffer());r.writeHead(res.status,{'Content-Type':u.endsWith('.json')?'application/json':'application/octet-stream'});return r.end(b);}catch(e){r.writeHead(502);return r.end('x');}}
 let p=path.join(ROOT,u);if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}
 r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const t0=Date.now();const log=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(1)+'s',...a);
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:600000});
const pg=await b.newPage();await pg.setViewport({width:412,height:915,deviceScaleFactor:1});
await pg.goto('http://127.0.0.1:'+PORT+'/',{waitUntil:'load',timeout:60000});
await pg.evaluate((RW,RH)=>{window.__outlineOn=false;window.__dbg.bloomPass.enabled=false;window.__dbg.renderer.setSize(8,8);window.__dbg.composer.setSize(8,8);window.__startLevel(1);},RW,RH);
await pg.waitForFunction(()=>(window.__avatar&&window.__avatar.ready)||window.__playerPartsErr,{timeout:90000,polling:500});
log('ready',JSON.stringify(await pg.evaluate(()=>window.__playerParts)));
const res=await pg.evaluate((RW,RH)=>{
 const S=window.__g.S,g=window.__g,c=window.__dbg.renderer.domElement,cam=window.__dbg.composer.passes[0].camera;
 window.__outlineOn=true;window.__dbg.bloomPass.enabled=true;
 window.__dbg.renderer.setPixelRatio(1);window.__dbg.renderer.setSize(RW,RH,false);window.__dbg.composer.setSize(RW,RH);
 cam.aspect=412/915;cam.updateProjectionMatrix();
 window.__startLevel(1);S.paused=true;
 const out=[],marks=[],ts=[];const dt=1/16;
 for(let i=0;i<96;i++){
  S.paused=false;S.invul=1e9;
  if(i===19)g.act.right();if(i===35)g.act.left();if(i===48)g.act.jump();if(i===64)g.act.down();if(i===80)g.act.right();
  const a=performance.now();g.upd(dt);S.paused=true;
  window.__silhouetteMask();window.__composer.render();
  out.push(c.toDataURL('image/jpeg',0.86).split(',')[1]);ts.push(Math.round(performance.now()-a));
  marks.push({i,s:Math.round(S.s),slide:+S.slide.toFixed(2),y:+S.y.toFixed(2),lane:S.lane,pose:window.__slidePose?window.__slidePose.pitch:0});
 }
 return {out,marks,ts};
},RW,RH);
log('frames',res.out.length,'ms/frame',res.ts.slice(0,4),'total',res.ts.reduce((a,b)=>a+b,0));
res.out.forEach((d,k)=>fs.writeFileSync(`${FD}/c${String(k).padStart(4,'0')}.jpg`,Buffer.from(d,'base64')));
log('slide marks',JSON.stringify(res.marks.filter(m=>m.slide>0||m.y>0).slice(0,4)),JSON.stringify(res.marks.slice(-2)));
srv.close();b.disconnect();process.exit(0);
