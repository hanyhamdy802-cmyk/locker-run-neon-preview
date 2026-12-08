import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage(); await p.setViewport({width:400,height:800});
await p.goto('http://127.0.0.1:8099/?test',{waitUntil:'load'});
await p.waitForFunction(()=>window.__g,{timeout:60000});
const r=await p.evaluate(()=>{const g=window.__g;g.startRun(7,0);const S=g.S;
  for(const o of g.entities()) if(!['coin','pu'].includes(o.type)) o.s=-1e4;
  for(let i=0;i<90;i++){S.invul=1e9;g.upd(1/60);} g.render();
  const cv=g.renderer.domElement, c=document.createElement('canvas'); c.width=cv.width; c.height=cv.height; c.getContext('2d').drawImage(cv,0,0);
  const px=c.getContext('2d').getImageData(Math.round(cv.width*0.5), Math.round(cv.height*0.62),1,1).data;
  const before=[px[0],px[1],px[2]];
  const mats=new Set(); g.scene.traverse(o=>{if(o.isMesh&&o.material&&o.material.emissiveMap&&o.material.color)mats.add(o.material);});
  for(const m of mats){ m.color.setHex(0x000000); m.emissive.setHex(0x000000); }
  g.render();
  const c2=document.createElement('canvas'); c2.width=cv.width; c2.height=cv.height; c2.getContext('2d').drawImage(cv,0,0);
  const px2=c2.getContext('2d').getImageData(Math.round(cv.width*0.5), Math.round(cv.height*0.62),1,1).data;
  return {before, afterBlack:[px2[0],px2[1],px2[2]], mats:mats.size};});
console.log(JSON.stringify(r));
await b.close(); process.exit(0);
