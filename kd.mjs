import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=4631;
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'text/html');r.end(d);}catch(e){r.writeHead(404);r.end('x');}}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:240,height:460});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
const out=await pg.evaluate(()=>{const g=window.__g,S=g.S;
 g.startRun(777,0); S.invul=999; S.s=4; for(let i=0;i<40;i++)g.step(1/60);
 let n=0; while(S.s<200&&n<400){g.step(1/60);n++;}
 const t=[]; for(const c of g.chunksRef())for(const e of c.ents){if(e.type==='coin'||e.type==='pu')continue; if(e.s<200)t.push(e.type+'@'+Math.round(e.s));}
 const gs=g.gateStats?JSON.stringify(Object.keys(g.gateStats)):'nog';
 return {s:+S.s.toFixed(0), list:t.sort(), gs};
});
console.log(JSON.stringify(out));
await b.close();srv.close();process.exit(0);
