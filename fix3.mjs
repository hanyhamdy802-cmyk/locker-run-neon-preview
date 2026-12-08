import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage(); await p.setViewport({width:450,height:800}); p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://127.0.0.1:8099/?test',{waitUntil:'load'});
const run=async(name,seed,s0,frames,every)=>{ await p.evaluate(([seed,s0])=>__g.startRun(seed,s0),[seed,s0]); let k=0;
 for(let t=0;t<frames;t++){ await p.evaluate(()=>{const g=__g,S=g.S; if(S.over){S.over=false;S.run=true} for(const o of g.entities()) if(o.type!=='coin'&&o.type!=='pu') o.s=-1e4; g.step(1/30)}); if(t%every===every-1) await p.screenshot({path:`/tmp/${name}${k++}.png`}); } };
// find banked point in L1
await run('i4',21,5000,60,30);
await p.evaluate(()=>__g.startRun(21,5000)); 
const ok = await p.evaluate(()=>{const g=__g,S=g.S; for(let t=0;t<200;t++){ for(const o of g.entities()) if(o.type!=='coin'&&o.type!=='pu') o.s=-1e4; g.upd(1/30); const cs=g.entities().filter(e=>e.type==='coin'&&e.alive&&e.s>S.s+14&&e.s<S.s+40); if(cs.length>=4){ const c=cs[0]; const T=g.THREE; const cam=g.camera; const p=c.m.position.clone(); const up=c.f.U, R=c.f.R, F=c.f.F; cam.position.copy(p).addScaledVector(up,2.2).addScaledVector(R,3.2).addScaledVector(F,-5); cam.up.copy(up); cam.lookAt(p); cam.fov=60; cam.updateProjectionMatrix(); g.render(); return {n:cs.length,s:S.s}; } } return null;});
console.log('cluster',JSON.stringify(ok)); await p.screenshot({path:'/tmp/cluster.png'});
await p.evaluate(()=>__g.startRun(21,5000)); 
const ok = await p.evaluate(()=>{const g=__g,S=g.S; for(let t=0;t<200;t++){ for(const o of g.entities()) if(o.type!=='coin'&&o.type!=='pu') o.s=-1e4; g.upd(1/30); const cs=g.entities().filter(e=>e.type==='coin'&&e.alive&&e.s>S.s+14&&e.s<S.s+40); if(cs.length>=4){ const c=cs[0]; const T=g.THREE; const cam=g.camera; const p=c.m.position.clone(); const up=c.f.U, R=c.f.R, F=c.f.F; cam.position.copy(p).addScaledVector(up,2.2).addScaledVector(R,3.2).addScaledVector(F,-5); cam.up.copy(up); cam.lookAt(p); cam.fov=60; cam.updateProjectionMatrix(); g.render(); return {n:cs.length,s:S.s}; } } return null;});
console.log('cluster',JSON.stringify(ok)); await p.screenshot({path:'/tmp/cluster.png'});
await b.close();
EOF
python3 - <<'EOF'
p='/home/sandbox/v6/fix3.mjs'; s=open(p).read()
s=s.replace("await p.evaluate(()=>__g.startRun(21,5000)); 
const ok = await p.evaluate(()=>{const g=__g,S=g.S; for(let t=0;t<200;t++){ for(const o of g.entities()) if(o.type!=='coin'&&o.type!=='pu') o.s=-1e4; g.upd(1/30); const cs=g.entities().filter(e=>e.type==='coin'&&e.alive&&e.s>S.s+14&&e.s<S.s+40); if(cs.length>=4){ const c=cs[0]; const T=g.THREE; const cam=g.camera; const p=c.m.position.clone(); const up=c.f.U, R=c.f.R, F=c.f.F; cam.position.copy(p).addScaledVector(up,2.2).addScaledVector(R,3.2).addScaledVector(F,-5); cam.up.copy(up); cam.lookAt(p); cam.fov=60; cam.updateProjectionMatrix(); g.render(); return {n:cs.length,s:S.s}; } } return null;});
console.log('cluster',JSON.stringify(ok)); await p.screenshot({path:'/tmp/cluster.png'});
await b.close();","""await p.evaluate(()=>__g.startRun(21,5000)); 
const ok = await p.evaluate(()=>{const g=__g,S=g.S; for(let t=0;t<200;t++){ for(const o of g.entities()) if(o.type!=='coin'&&o.type!=='pu') o.s=-1e4; g.upd(1/30); const cs=g.entities().filter(e=>e.type==='coin'&&e.alive&&e.s>S.s+14&&e.s<S.s+40); if(cs.length>=4){ const c=cs[0]; const T=g.THREE; const cam=g.camera; const p=c.m.position.clone(); const up=c.f.U, R=c.f.R, F=c.f.F; cam.position.copy(p).addScaledVector(up,2.2).addScaledVector(R,3.2).addScaledVector(F,-5); cam.up.copy(up); cam.lookAt(p); cam.fov=60; cam.updateProjectionMatrix(); g.render(); return {n:cs.length,s:S.s}; } } return null;});
console.log('cluster',JSON.stringify(ok)); await p.screenshot({path:'/tmp/cluster.png'});
await p.evaluate(()=>__g.startRun(21,5000)); 
const ok = await p.evaluate(()=>{const g=__g,S=g.S; for(let t=0;t<200;t++){ for(const o of g.entities()) if(o.type!=='coin'&&o.type!=='pu') o.s=-1e4; g.upd(1/30); const cs=g.entities().filter(e=>e.type==='coin'&&e.alive&&e.s>S.s+14&&e.s<S.s+40); if(cs.length>=4){ const c=cs[0]; const T=g.THREE; const cam=g.camera; const p=c.m.position.clone(); const up=c.f.U, R=c.f.R, F=c.f.F; cam.position.copy(p).addScaledVector(up,2.2).addScaledVector(R,3.2).addScaledVector(F,-5); cam.up.copy(up); cam.lookAt(p); cam.fov=60; cam.updateProjectionMatrix(); g.render(); return {n:cs.length,s:S.s}; } } return null;});
console.log('cluster',JSON.stringify(ok)); await p.screenshot({path:'/tmp/cluster.png'});
await b.close();""")
open(p,'w').write(s)
(s)
