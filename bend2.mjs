import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto(process.argv[2],{waitUntil:'load',timeout:60000});
await pg.waitForFunction(()=>window.__shapes&&window.__g&&window.__startLevel,{timeout:60000,polling:300}).catch(()=>{});
await new Promise(r=>setTimeout(r,1200));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,FA=window.__shapes.frameAt;
  const bend=(s)=>{ const a=FA(s),b2=FA(s+2); const dot=Math.max(-1,Math.min(1,a.F.x*b2.F.x+a.F.z*b2.F.z)); return Math.acos(dot)/2; };
  const spots=[];
  for(let l=1;l<=6;l++){
    window.__startLevel(l);
    let best={k:0,s:0};
    for(let s=S.s;s<S.s+2400;s+=25){ const k=bend(s); if(k>best.k) best={k,s}; }
    spots.push({level:l,s:+best.s.toFixed(0),k:+best.k.toFixed(5),r:+(1/Math.max(1e-9,best.k)).toFixed(1)});
  }
  spots.sort((a,b)=>b.k-a.k);
  const t=spots[0];
  // build the world at the tightest bend, then raycast the drawn asphalt
  window.__startLevel(t.level); g.advance(t.s); g.upd(1/60);
  const f=FA(t.s);
  const y0=f.p.y+1.2;
  const hit=(off)=>{ const x=f.p.x+f.R.x*off, z=f.p.z+f.R.z*off; return g.roadHit(x,y0,z); };
  let lo=null,hi=null; const gaps=[];
  for(let off=-8;off<=8.0001;off+=0.1){ const y=hit(off); if(y!==null){ if(lo===null) lo=off; hi=off; } else if(lo!==null && hi!==null && off>hi+0.15) break; }
  const lanes=[-1,0,1].map(l=>{ const off=l*2.4, y=hit(off); return {lane:l,off,onRoad:y!==null,y:y===null?null:+y.toFixed(2)}; });
  // player's actual world position at this s, from the game itself
  S.s=t.s; g.upd(1/60);
  const pp=g.playerRef().position;
  const py=g.roadHit(pp.x, pp.y+1.2, pp.z);
  return {spots, tightest:t, drawn:{inner:lo,outer:hi,halfWidth:lo===null?null:+((hi-lo)/2).toFixed(2)}, lanes, player:{x:+pp.x.toFixed(2),y:+pp.y.toFixed(2),z:+pp.z.toFixed(2),overRoad:py!==null}};
});
console.log(JSON.stringify(out));
b.disconnect();process.exit(0);
