import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto(process.argv[2],{waitUntil:'load',timeout:60000});
await pg.waitForFunction(()=>window.__shapes&&window.__g&&window.__startLevel,{timeout:60000,polling:300}).catch(()=>{});
await new Promise(r=>setTimeout(r,1200));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,FA=window.__shapes.frameAt;
  window.__startLevel(1);
  let best={k:0,s:0};
  for(let s=20;s<14000;s+=2){
    const a=FA(s), b2=FA(s+2);
    const dot=Math.max(-1,Math.min(1,a.F.x*b2.F.x+a.F.z*b2.F.z));
    const k=Math.acos(dot)/2;             // radians per metre
    if(k>best.k) best={k,s};
  }
  const s0=best.s, f=FA(s0);
  const scan=(off)=>{ const q={x:f.p.x+f.R.x*off, z:f.p.z+f.R.z*off}; const y=g.roadHit(q.x,f.p.y+1,q.z); return y; };
  let lo=null,hi=null;
  for(let off=-8;off<=8.0001;off+=0.1){ if(scan(off)!==null){ if(lo===null) lo=off; hi=off; } }
  const lanes=[-1,0,1].map(l=>{ const off=l*2.4; const y=scan(off); return {lane:l, off, onRoad:y!==null}; });
  const radius=1/Math.max(1e-9,best.k);
  return {tightestS:+s0.toFixed(1), curvature:+best.k.toFixed(5), radius:+radius.toFixed(1),
          drawn:{inner:lo===null?null:+lo.toFixed(2), outer:hi===null?null:+hi.toFixed(2), halfWidth:lo===null?null:+((hi-lo)/2).toFixed(2)},
          lanes};
});
console.log(JSON.stringify(out));
b.disconnect();process.exit(0);
