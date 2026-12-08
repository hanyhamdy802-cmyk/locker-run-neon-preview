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
  // ---- census of hazard types over each level ----
  const census={};
  for(let l=1;l<=6;l++){
    window.__startLevel(l);
    let d=S.s, guard=0;
    while(guard++<60){
      g.advance(d); g.upd(1/60);
      for(const e of g.entities()){
        if(!e.d) continue;
        const k=e.type; const c=census[k]||(census[k]={n:0,minD:9,maxD:0,levels:{}});
        c.n++; c.minD=Math.min(c.minD,e.d); c.maxD=Math.max(c.maxD,e.d); c.levels[l]=1;
      }
      d+=100;
    }
  }
  const put=(li,haz)=>{
    window.__startLevel(li+1);
    g.advance(TOPD[li]); g.upd(1/60);
    S.s=haz.s-6; S.sBefore=S.s; S.lane=haz.lane; S.lx0=haz.lane*LANE; S.x=haz.lane*LANE; S.lt=99;
    S.y=0; S.vy=0; S.hits=0; S.over=false; S.invul=0; S.slide=0; S.boostT=0; S.jumpBuf=0;
  };
  const ride=(li,fps,haz)=>{
    const dt=1/fps; let hit=false,ticks=0;
    while(ticks<400 && S.s<haz.s+10 && !S.over){ S.speed=TOPV[li]; g.upd(dt); ticks++; if(S.hits>0||S.over) hit=true; }
    return {hit,over:!!S.over,hits:S.hits||0,ticks,reach:+(haz.d/2+0.35).toFixed(2),step:+(TOPV[li]/fps).toFixed(2),d:haz.d,lane:haz.lane};
  };
  const findHaz=(li,type,pick)=>{
    window.__startLevel(li+1); g.advance(TOPD[li]); g.upd(1/60);
    const cands=g.entities().filter(e=>e.type===type&&e.s>S.s+8&&e.s<S.s+600).sort((a,b)=>a.s-b.s);
    if(!cands.length) return null;
    const h=pick==='narrow'?cands.reduce((a,b)=>b.d<a.d?b:a):cands[0];
    for(const e of g.entities()) if(e!==h && e.d && Math.abs(e.s-h.s)<80) e.s=-99999;
    return {s:h.s,lane:h.lane,d:h.d,h:h.h,high:!!(h.m&&h.m.userData&&h.m.userData.high),lethal:!!h.lethal,type:h.type};
  };
  const rows=[];
  for(let li=0;li<6;li++){
    const row={level:li+1, top:TOPV[li]};
    for(const fps of [30,60]){
      const res={};
      for(const [label,type,pick] of [['block','block','first'],['narrow','block','narrow'],['wall','wall','first'],['mover','mover','first']]){
        const h=findHaz(li,type,pick);
        if(!h){ res[label]='none'; continue; }
        put(li,h); const r=ride(li,fps,h);
        res[label]=r.hit?'caught':'MISSED';
        if(label==='block'||label==='narrow') res[label+'_d']=r.d;
        if(label==='narrow') res.narrow_step=r.step;
        if(fps===30) res[label+'_reach']=r.reach;
      }
      // empty road: nothing inside 20 m may ever fire
      window.__startLevel(li+1); g.advance(TOPD[li]); g.upd(1/60);
      S.hits=0; S.over=false; S.invul=0; S.boostT=0; S.lane=0; S.lx0=0; S.x=0; S.lt=99;
      const dt=1/fps, s0=S.s; let ticks=0; const want=Math.round(300/(TOPV[li]*dt));
      while(ticks<want && !S.over){
        for(const e of g.entities()) if(e.d && e.s>S.s-5 && e.s<S.s+20) e.s=-99999;
        S.speed=TOPV[li]; g.upd(dt); ticks++;
      }
      res['empty'+fps]=(S.hits>0||S.over)?'KILLED':'clean';
      res['empty'+fps+'_m']=Math.round(S.s-s0);
      row['f'+fps]=res;
    }
    rows.push(row);
  }
  return {census, rows};
});
console.log('build='+build);
console.log(JSON.stringify(out,null,1));
console.log('pageerrors='+JSON.stringify(errs));
b.disconnect();process.exit(0);
