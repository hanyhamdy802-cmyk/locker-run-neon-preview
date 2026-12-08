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
  const set=(k,v)=>{S[k]=v;};
  // ---- 1. find each level's top-speed distance by walking the level with advance() ----
  const lv=[];
  for(let l=1;l<=6;l++){
    window.__startLevel(l);
    let best={sp:-1,d:null,lv:null}, guard=0;
    let d=S.s, cur=S.level;
    while(guard++<60){
      g.advance(d);
      const sp=g.speedAt(d), L=S.level;
      if(sp>best.sp){ best={sp,d,lv:L}; }
      if(L!==cur) break;
      d+=100;
    }
    lv.push({level:l, top:+best.sp.toFixed(2), d:Math.round(best.d), seenLevel:best.lv});
  }
  const TOPV=lv.map(x=>x.top), TOPD=lv.map(x=>x.d);
  // ---- 2. one scenario: put the player 6 m before a real hazard of the wanted kind and ride into it ----
  const scenario=(li,kind,fps)=>{
    window.__startLevel(li+1);
    g.advance(TOPD[li]);
    S.paused=false; g.upd(1/60);
    const ents=g.entities();
    const cand=ents.filter(e=>e.type===kind && e.s>S.s+8 && e.s<S.s+500).sort((a,b)=>a.s-b.s)[0];
    if(!cand) return {hit:null,err:'no '+kind+' ahead'};
    for(const e of ents){ if(e!==cand && (e.type==='block'||e.type==='bar'||e.type==='mover') && Math.abs(e.s-cand.s)<80) e.s=-99999; }
    S.s=cand.s-6; S.sBefore=S.s; S.x=cand.lane*LANE; S.y=0; S.vy=0; S.hits=0; S.over=false; S.invul=0; S.slide=0; S.jumpBuf=0; S.boostT=0;
    const dt=1/fps; let hit=false,ticks=0;
    while(ticks<300 && S.s<cand.s+10 && !S.over){ S.speed=TOPV[li]; g.upd(dt); ticks++; if(S.hits>0||S.over) hit=true; }
    return {hit, over:!!S.over, hits:S.hits||0, ticks, reach:+(cand.d/2+0.35).toFixed(2), step:+(TOPV[li]/fps).toFixed(2), d:cand.d};
  };
  // ---- 3. empty road: nothing in reach may ever fire ----
  const emptyRoad=(li,fps)=>{
    window.__startLevel(li+1);
    g.advance(TOPD[li]);
    S.paused=false; g.upd(1/60);
    S.hits=0; S.over=false; S.invul=0; S.boostT=0;
    const dt=1/fps, s0=S.s; let ticks=0;
    const want=Math.round(300/(TOPV[li]*dt));
    while(ticks<want && !S.over){
      for(const e of g.entities()){ if((e.type==='block'||e.type==='bar'||e.type==='mover') && e.s>S.s-5 && e.s<S.s+20) e.s=-99999; }
      S.speed=TOPV[li]; g.upd(dt); ticks++;
    }
    return {hit:(S.hits>0||S.over), travelled:Math.round(S.s-s0), ticks};
  };
  const rows=[];
  for(let li=0;li<6;li++){
    const r={level:li+1, top:TOPV[li]};
    for(const fps of [30,60]){
      const blk=scenario(li,'block',fps), bar=scenario(li,'bar',fps), emp=emptyRoad(li,fps);
      r['b'+fps]=blk.hit===null?('none'):(blk.hit?'caught':'MISSED');
      r['r'+fps]=bar.hit===null?('none'):(bar.hit?'caught':'MISSED');
      r['e'+fps]=emp.hit?'KILLED':'clean';
      if(fps===30){ r.blk=blk; r.bar=bar; }
      r['emp'+fps]=emp;
    }
    rows.push(r);
  }
  return {lv, rows};
});
console.log('build='+build);
console.log(JSON.stringify(out,null,1));
console.log('pageerrors='+JSON.stringify(errs));
b.disconnect();process.exit(0);
