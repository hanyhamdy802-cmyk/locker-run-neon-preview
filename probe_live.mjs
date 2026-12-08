import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
const r=await pg.evaluate(()=>({rs:document.readyState,loop:window.__loopFrames||0,
 parts:window.__playerParts||null,perr:window.__playerPartsErr||null,av:window.__avatar||null,run:!!window.__runMode,
 S:window.__g?{run:window.__g.S.run,over:window.__g.S.over,s:Math.round(window.__g.S.s),fps:window.__g.S.fps||null}:null,
 res:performance.getEntriesByType('resource').filter(e=>/player|glb|parts|main-/.test(e.name)).map(e=>({n:e.name.split('/').pop(),b:e.transferSize||0,d:Math.round(e.duration)})).slice(0,60)}));
const {res,...rest}=r;console.log(JSON.stringify(rest));console.log('resources',res.length,JSON.stringify(res.map(x=>x.n).slice(-6)), 'bytes', res.reduce((a,x)=>a+x.b,0));
b.disconnect();process.exit(0);
