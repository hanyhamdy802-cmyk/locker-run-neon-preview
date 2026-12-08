import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto(process.argv[2],{waitUntil:'load',timeout:60000});
await pg.waitForFunction(()=>window.__g&&window.__startLevel,{timeout:60000,polling:300}).catch(()=>{});
await new Promise(r=>setTimeout(r,1200));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,res=[];
  for(let l=1;l<=6;l++){
    window.__startLevel(l); g.advance(S.s+600); g.upd(1/60);
    const es=g.entities(); const hist={};
    for(const e of es) hist[e.type]=(hist[e.type]||0)+1;
    const ahead=es.filter(e=>e.type!=='coin'&&e.type!=='pu'&&e.s>S.s+5&&e.s<S.s+600)
      .sort((a,b)=>a.s-b.s).slice(0,6)
      .map(e=>({type:e.type,lane:e.lane,d:e.d,h:e.h,y:e.y,lethal:!!e.lethal,high:!!(e.m&&e.m.userData&&e.m.userData.high),s:Math.round(e.s)}));
    res.push({level:l,s:Math.round(S.s),hist,ahead});
  }
  return res;
});
console.log(JSON.stringify(out,null,1));
b.disconnect();process.exit(0);
