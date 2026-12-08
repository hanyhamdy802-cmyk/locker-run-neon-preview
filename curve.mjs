import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto(process.argv[2],{waitUntil:'load',timeout:60000});
await pg.waitForFunction(()=>window.__g&&window.__startLevel,{timeout:60000,polling:300}).catch(()=>{});
await new Promise(r=>setTimeout(r,1200));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S;
  window.__startLevel(1);
  // curvature scan over the whole track
  let best={k:0,s:0};
  for(let s=20;s<14000;s+=5){
    const a=g.ensure?null:null;
    const f1=g.sample?null:null;
  }
  return 'noop';
});
console.log(out);
b.disconnect();process.exit(0);
