import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=await b.newPage();
await pg.setCacheEnabled(false);
await pg.goto(process.argv[2],{waitUntil:'load',timeout:60000});
await pg.waitForFunction(()=>window.__g&&window.__startLevel,{timeout:60000,polling:300}).catch(()=>{});
await new Promise(r=>setTimeout(r,1200));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,LANE=2.4,log=[];
  // where do bars live?
  const barSpots=[];
  for(let l=1;l<=6;l++){
    window.__startLevel(l);
    let d=S.s, guard=0; const seen=new Set();
    while(guard++<80){
      g.advance(d); g.upd(1/60);
      for(const e of g.entities()) if(e.type==='bar'||e.type==='gate') { const k=e.type+'@'+Math.round(e.s); if(!seen.has(k)){seen.add(k);barSpots.push({l,type:e.type,s:Math.round(e.s),lane:e.lane,d:e.d,h:e.h});} }
      d+=100;
    }
  }
  log.push({barSpots:barSpots.slice(0,20), barCount:barSpots.length});
  // why did L4 and L6 miss?
  for(const li of [3,5]){
    window.__startLevel(li+1); g.advance([902,2402,4902,7902,11902,15002][li]); g.upd(1/60);
    const ents=g.entities();
    const cand=ents.filter(e=>e.type==='block'&&e.s>S.s+8&&e.s<S.s+500).sort((a,b)=>a.s-b.s)[0];
    for(const e of ents){ if(e!==cand && (e.type==='block'||e.type==='mover') && Math.abs(e.s-cand.s)<80) e.s=-99999; }
    S.s=cand.s-6; S.sBefore=S.s; S.x=cand.lane*LANE; S.y=0; S.vy=0; S.hits=0; S.over=false; S.invul=0; S.slide=0;
    const ticks=[];
    for(let i=0;i<14;i++){
      S.speed=[26.16,33.17,41.31,49.82,60.48,72.5][li];
      g.upd(1/30);
      const still=ents.includes(cand);
      ticks.push({s:+S.s.toFixed(2), x:+S.x.toFixed(2), y:+S.y.toFixed(2), inList:still, es:still?+cand.s.toFixed(1):null, lane:cand.lane, hit:S.hits||0, over:!!S.over, invul:+(S.invul||0).toFixed(2)});
    }
    log.push({level:li+1, cand:{s:Math.round(cand.s),lane:cand.lane,d:cand.d,h:cand.h,lethal:!!cand.lethal}, ticks});
  }
  return log;
});
console.log(JSON.stringify(out,null,1));
b.disconnect();process.exit(0);
