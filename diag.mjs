import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:60000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
console.log(JSON.stringify(await pg.evaluate(()=>{
  const S=window.__g.S,g=window.__g,cl=window.__rider.charLean,av=window.__rider.avatar;
  window.__startLevel(1); S.paused=true;
  const trace=[];
  for(let i=0;i<10;i++){S.paused=false;S.invul=1e9;S.slide=1.0;g.upd(1/12);S.paused=true;
    trace.push({i,slide:+S.slide.toFixed(2),clRx:+cl.rotation.x.toFixed(3),clY:+cl.position.y.toFixed(3),avSy:+av.scale.y.toFixed(3),avRx:+av.rotation.x.toFixed(3)});}
  return {stockRider:window.__stockRider,neonRunner:!!window.__neonRunner,avatarModel:!!window.__avatarModel,rig:!!window.__rig,
    slidePose:window.__slidePose, trace, clName:cl.name, clParent:cl.parent&&cl.parent.type, avScale:av.scale.y};
})));
b.disconnect();
