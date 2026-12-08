import puppeteer from 'puppeteer-core';
import {spawn} from 'child_process';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--window-size=450,800']});
const p = await b.newPage(); await p.setViewport({width:450,height:800});
p.on('pageerror',e=>console.log('ERR',e.message)); p.on('console',m=>{if(m.type()==='error')console.log('console',m.text())});
await p.goto('http://127.0.0.1:8099/?test',{waitUntil:'load'});
const LV=[0,1000,2500,5000,8000,12000]; const only=process.argv[2]; const N=+process.argv[3]||240; const SEEDS=[1,2,3];
for(const seed of SEEDS) for(let L=0;L<6;L++){ if(only&&+only!==L)continue;
 await p.evaluate(([s,sd])=>__g.startRun(sd,s),[LV[L]+(L?5:0),seed]);
 for(let i=0;i<N;i++){ const st=await p.evaluate(()=>{const g=__g,S=g.S; if(S.over)return 1;
  const ob=g.entities().filter(e=>!['coin','pu'].includes(e.type)&&e.s>S.s-1&&e.s-S.s<22&&e.m.visible);
  const blocked=new Set(ob.filter(x=>x.type==='wall').map(x=>x.lane)); const o=ob[0];
  if(o){ if(o.type==='bar'||(o.type==='bar')){ if(o.s-S.s<8) g.act.down(); }
   else if(o.type==='block'){ if(o.lane===S.lane && o.s-S.s<6.5) g.act.jump(); }
   else if(o.type==='mover'){ if(S.lane<1 && o.s-S.s<20) g.act.right(); }
   else if(o.type==='wall'){ if(blocked.has(S.lane)){const fr=[-1,0,1].find(l=>!blocked.has(l)); S.lane+=Math.sign(fr-S.lane);} } }
  // prefer coin lane when safe
  g.upd(1/30); return 0;}); if(st)break;
  if(i===Math.floor(N*.6)) await p.evaluate(()=>__g.render()).then(()=>p.screenshot({path:`/tmp/L${L+1}s${seed}.png`}));
 }
 console.log('seed',seed,'L'+(L+1), JSON.stringify(await p.evaluate(()=>({s:Math.round(__g.S.s),lvl:__g.S.level,spd:+__g.S.speed.toFixed(1),coins:__g.S.coins,over:__g.S.over}))));
}
await b.close();
