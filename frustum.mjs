import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for (const [w,h,n] of [[450,800,'9:16 portrait'],[1280,720,'16:9 desktop']]) {
 const p=await b.newPage(); await p.setViewport({width:w,height:h}); p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto('http://127.0.0.1:8099/?test',{waitUntil:'load'});
 const r = await p.evaluate(()=>{ const g=__g,S=g.S; g.startRun(77,12000); const out={fovBase:null}; 
  for(let i=0;i<90;i++) g.step(1/30); // speed ramp stays >=35; force to 42 for test
  const cam=g.camera; cam.updateMatrixWorld(); const aspect=cam.aspect;
  const v=new g.THREE.Vector3(); const inF=(p)=>{v.copy(p).project(cam); return Math.abs(v.x)<=1&&Math.abs(v.y)<=1&&v.z<1;};
  // widest road edge at 20 m ahead of player, both edges, with fov at max (82)
  cam.fov=82; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const f=g.sample(S.s+20); const L=f.p.clone().addScaledVector(f.R,-5.4), R=f.p.clone().addScaledVector(f.R,5.4);
  out.edges20=[inF(L),inF(R)]; out.aspect=+aspect.toFixed(3); out.canvas=[document.getElementById('c').clientWidth,document.getElementById('c').clientHeight];
  out.speed=+S.speed.toFixed(1);
  // first obstacle at decision distance: reaction 0.35 s at level 6 -> distance = 0.35*speed; check it was in frustum at that distance + margin
  const dd=0.35*42; const ob=g.entities().filter(e=>!['coin','pu'].includes(e.type)&&e.s>S.s+dd);
  out.decisionDist=+dd.toFixed(1); if(ob[0]){ const e=ob[0]; out.firstObs={type:e.type,ahead:+(e.s-S.s).toFixed(1)};
    const at=e.m.position.clone(); out.obsInFrustumNow=inF(at);
    // would it be in frustum at decision distance + 0.55 s window? sample the track point at lane
    const pf=g.sample(S.s+dd); out.laneFrustumAtDecision=inF(pf.p.clone().addScaledVector(pf.R,e.lane*2.4)); }
  return out;});
 console.log(n, JSON.stringify(r)); await p.screenshot({path:`/tmp/fr-${n[0]}.png`});
}
await b.close();
