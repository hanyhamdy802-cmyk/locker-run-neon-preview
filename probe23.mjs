import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5233, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g,{timeout:60000});
const r=await pg.evaluate(()=>{const g=window.__g,S=g.S,DS=2,LANE=2.4;
  g.startRun(7); S.run=true; for(let i=0;i<600;i++){S.invul=1e9;g.upd(1/60);}
  const e=g.entities().find(x=>['block','wall'].includes(x.type)&&x.s>S.s+150&&x.s>200);
  const P=g.pts(); const x=e.lane*LANE, top=e.h||1;
  const D=g.speedAt(e.s)*1.2+1.5, sc=Math.max(0,e.s-D-7.5);
  const early=(e.s-D-7.5<0)||(Math.floor(e.s/DS)+1>=P.length);
  const fe=g.sample(sc), ft=g.sample(e.s);
  const se=fe.p.clone().addScaledVector(fe.R,x*.75).addScaledVector(fe.U,3.2);
  const st=ft.p.clone().addScaledVector(ft.R,x).addScaledVector(ft.U,top);
  const sd=st.clone().sub(se), len2=sd.lengthSq();
  const j0=Math.floor((e.s-20)/2);
  const before=g.sightOK(e);
  for(let j=j0-3;j<=j0+3;j++)P[j].p.addScaledVector(P[j].U,4);
  const during=g.sightOK(e);
  const dots=[];
  for(let j=Math.floor(sc/DS);j<=Math.floor(e.s/DS);j++){ const a=P[j]; const sp=a.p.clone().addScaledVector(a.R,x); const t=sp.clone().sub(se).dot(sd)/len2; const q=se.clone().addScaledVector(sd,t).sub(sp); dots.push({j,s:j*DS,t:+t.toFixed(3),dot:+q.dot(a.U).toFixed(2)}); }
  return {e_s:+e.s.toFixed(1),D:+D.toFixed(1),sc:+sc.toFixed(1),early,before,during,jFrom:Math.floor(sc/DS),jTo:Math.floor(e.s/DS),j0,
    inRange:dots.filter(d=>d.j>=j0-3&&d.j<=j0+3), minDot:Math.min(...dots.map(d=>d.dot)), n:dots.length};});
console.log(JSON.stringify(r).slice(0,1400));
await b.close(); srv.close(); process.exit(0);
