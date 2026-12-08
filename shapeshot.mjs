import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const PORT = 4651, ROOT = path.resolve('dist');
const M = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const srv = http.createServer((q,r)=>{ let p=path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if(p.endsWith('/')) p+='index.html'; if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');} r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'}); fs.createReadStream(p).pipe(r); }).listen(PORT);
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome', headless:'new', args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--window-size=390,844']});
const pg = await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e).slice(0,160)));
await pg.goto('http://localhost:'+PORT+'/',{waitUntil:'load'});
await pg.waitForFunction('window.__g && window.__g.startRun && window.__shapes',{timeout:60000});
const LV=[0,1000,2500,5000,8000,12000];
const res=[];
for (const lv of [0,1,2,3]) {
  await pg.evaluate((s0)=>{ window.__placedShapes=[]; window.__g.startRun(777, s0);
    const S=window.__g.S; if(window.__ka) clearInterval(window.__ka);
    window.__ka=setInterval(()=>{ if(S){ S.invul=999; S.pu.shield=0; S.over=false; } },20); }, LV[lv]+10);
  // advance to the shape's start
  let placed=null;
  try { await pg.waitForFunction(()=>window.__placedShapes && window.__placedShapes.length>0, {timeout:60000}); placed = await pg.evaluate(()=>window.__placedShapes[window.__placedShapes.length-1]); } catch(e) { res.push({lv:lv+1, err:'not placed'}); continue; }
  const target = placed.s - 26;
  await pg.waitForFunction(`window.__g.S.s >= ${target}`, {timeout:60000}).catch(()=>{});
  await pg.evaluate(()=>{ const S=window.__g.S; S.paused=true; S.invul=999; S.pu.shield=0; });
  await new Promise(r=>setTimeout(r,320));
  const st = await pg.evaluate(()=>({s:+window.__g.S.s.toFixed(1), spd:+window.__g.S.speed.toFixed(1)}));
  const f = '/downloads/shape-L'+(lv+1)+'-'+placed.name+'.png';
  await pg.screenshot({path:f});
  res.push({lv:lv+1, name:placed.name, shapeS:placed.s, len:placed.len, radius:placed.radius, clamped:placed.clamped, camS:st.s, spd:st.spd, shot:f});
}
console.log(JSON.stringify({res, errs, all:await pg.evaluate(()=>window.__placedShapes||[])}));
await b.close(); srv.close(); process.exit(0);
