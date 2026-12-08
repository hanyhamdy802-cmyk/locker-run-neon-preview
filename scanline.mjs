import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,comp=window.__dbg.composer,c=window.__dbg.renderer.domElement,R=window.__dbg.renderer;
  window.__startLevel(1);S.paused=true;
  for(let i=0;i<200;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  comp.passes[0].camera.aspect=412/915;comp.passes[0].camera.updateProjectionMatrix();
  R.setPixelRatio(1);R.setSize(412,915,false);comp.setSize(412,915);
  const cv=document.createElement('canvas'); cv.width=412; cv.height=915; const cx=cv.getContext('2d',{willReadFrequently:true});
  const line=(y)=>{ cx.drawImage(c,0,0); const d=cx.getImageData(0,y,412,1).data; const a=[]; for(let x=0;x<412;x+=20){const i=x*4; a.push(Math.round((d[i]+d[i+1]+d[i+2])/3));} return a; };
  window.__silhouetteMask();comp.render(); const compLine=line(700);
  R.render(g.scene,comp.passes[0].camera); const rawLine=line(700);
  return {compLine, rawLine};
});
console.log('composer y=700 :', out.compLine.join(' '));
console.log('raw      y=700 :', out.rawLine.join(' '));
b.disconnect();process.exit(0);
