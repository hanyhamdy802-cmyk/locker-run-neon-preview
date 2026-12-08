import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:900000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.reload({waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
await pg.waitForFunction(()=>window.__avatar&&window.__avatar.ready,{timeout:120000,polling:500});
const out=await pg.evaluate(()=>{
  const g=window.__g,S=g.S,T=window.__THREE;
  for(let i=0;i<200;i++){S.paused=false;S.invul=1e9;g.upd(1/60);S.paused=true;}
  const bad=[];
  g.scene.traverse(o=>{
    const m=o.material; if(!m) return;
    const c=m.color; if(!c) return;
    if(!isFinite(c.r)||!isFinite(c.g)||!isFinite(c.b)){
      const wp=new T.Vector3(); o.getWorldPosition(wp);
      bad.push({name:o.name,geo:o.geometry&&o.geometry.type,params:o.geometry&&o.geometry.parameters?JSON.stringify(o.geometry.parameters).slice(0,120):'',mat:m.type,rgb:[c.r,c.g,c.b],op:m.opacity,blend:m.blending,map:m.map?m.map.image.width+'x'+m.map.image.height:null,pos:[+wp.x.toFixed(1),+wp.y.toFixed(1),+wp.z.toFixed(1)],scale:[+o.scale.x.toFixed(2),+o.scale.y.toFixed(2),+o.scale.z.toFixed(2)],vis:o.visible});
    }
  });
  return bad;
});
console.log("count",out.length);out.slice(0,12).forEach(o=>console.log(JSON.stringify(o)));
b.disconnect();process.exit(0);
