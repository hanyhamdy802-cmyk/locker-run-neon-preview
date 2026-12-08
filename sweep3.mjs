import puppeteer from 'puppeteer-core';
const URL = process.argv[2];
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:280000});
const pg=await b.newPage();
const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
await pg.setCacheEnabled(false);
await pg.goto(URL,{waitUntil:'load',timeout:60000});
const build=await pg.evaluate(()=>[...document.scripts].map(s=>s.src).filter(s=>/main-/.test(s)).join(','));
await pg.waitForFunction(()=>window.__g&&window.__g.S&&window.__startLevel,{timeout:60000,polling:300}).catch(()=>{});
await new Promise(r=>setTimeout(r,1500));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,LANE=2.4;
  const TOPD=[902,2402,4902,7902,11902,15002], TOPV=[26.16,33.17,41.31,49.82,60.48,72.5];
  // one scenario, set up once: the same entity object is the one that must be hit
  const run=(li,type,pick,fps)=>{
    window.__startLevel(li+1); g.advance(TOPD[li]); g.upd(1/60);
    const ents=g.entities();
    const cands=ents.filter(e=>e.type===type&&e.s>S.s+8&&e.s<S.s+600).sort((a,b)=>a.s-b.s);
    if(!cands.length) return {state:'none'};
    const h=pick==='narrow'?cands.reduce((a,b)=>b.d<a.d?b:a):cands[0];
    for(const e of ents) if(e!==h && e.d && Math.abs(e.s-h.s)<80) e.s=-99999;
    S.s=h.s-6; S.sBefore=S.s; S.lane=h.lane; S.lx0=h.lane*LANE; S.x=h.lane*LANE; S.lt=99;
    S.y=0; S.vy=0; S.hits=0; S.over=false; S.invul=0; S.slide=0; S.boostT=0; S.jumpBuf=0;
    const dt=1/fps; let hit=false,ticks=0,inListAtCross=null;
    while(ticks<400 && S.s<h.s+10 && !S.over){
      S.speed=TOPV[li]; g.upd(dt); ticks++;
      if(Math.abs(S.s-h.s)<3) inListAtCross=ents.includes(h);
      if(S.hits>0||S.over) hit=true;
    }
    return {state:hit?'caught':'MISSED', d:h.d, lane:h.lane, reach:+(h.d/2+0.35).toFixed(2), step:+(TOPV[li]/fps).toFixed(2), ticks, inList:inListAtCross, over:!!S.over};
  };
  const empty=(li,fps)=>{
    window.__startLevel(li+1); g.advance(TOPD[li]); g.upd(1/60);
    S.hits=0; S.over=false; S.invul=0; S.boostT=0; S.lane=0; S.lx0=0; S.x=0; S.lt=99;
    const dt=1/fps, s0=S.s; let ticks=0; const want=Math.round(300/(TOPV[li]*dt));
    while(ticks<want && !S.over){
      for(const e of g.entities()) if(e.d && e.s>S.s-5 && e.s<S.s+20) e.s=-99999;
      S.speed=TOPV[li]; g.upd(dt); ticks++;
    }
    return {state:(S.hits>0||S.over)?'KILLED':'clean', m:Math.round(S.s-s0)};
  };
  const rows=[];
  for(let li=0;li<6;li++){
    const row={level:li+1, top:TOPV[li], r:{}};
    for(const fps of [30,60]){
      row.r[fps]={ block:run(li,'block','first',fps), narrow:run(li,'block','narrow',fps), mover:run(li,'mover','first',fps), empty:empty(li,fps) };
    }
    rows.push(row);
  }
  return rows;
});
console.log('build='+build);
console.log(JSON.stringify(out,null,1));
console.log('pageerrors='+JSON.stringify(errs));
b.disconnect();process.exit(0);
