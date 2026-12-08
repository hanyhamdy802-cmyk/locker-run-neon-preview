import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=4621;
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const p=path.join('dist',u==='/'?'index.html':u);try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');r.end(d);}catch(e){r.writeHead(404);r.end('x');}}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless:true});
const pg=await b.newPage();await pg.setViewport({width:240,height:460});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
const out=await pg.evaluate(()=>{const g=window.__g,S=g.S,LV=[0,1000,2500,5000,8000,12000],res=[];
 for(let L=0;L<6;L++){const a=LV[L],b2=L<5?LV[L+1]:15000,span=b2-a,end=a+span*0.2;
  g.startRun(777,0);S.invul=999;S.s=a+4;for(let i=0;i<40;i++)g.step(1/60);
  const seen=new Map();let n=0;
  while(S.s<end&&n<900){g.step(1/60);n++;for(const c of g.chunksRef())for(const e of c.ents){if(e.type==='coin'||e.type==='pu')continue;if(!seen.has(e))seen.set(e,e.s);}}
  const rows=[...seen.entries()].filter(([e,s])=>s>=a+4&&s<end).map(([e,s])=>({t:e.type,s:Math.round(s),lane:e.lane}));
  res.push({L:L+1,rows});}
 return res});
for(const r of out){console.log('L'+r.L, JSON.stringify(r.rows));}
await b.close();srv.close();process.exit(0);
