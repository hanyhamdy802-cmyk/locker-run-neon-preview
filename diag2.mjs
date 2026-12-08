import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
pg.on('pageerror',e=>console.log('ERR',String(e).slice(0,300)));
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/?test=1',{waitUntil:'load',timeout:90000});
await pg.waitForFunction(()=>window.__g,{timeout:60000}); await new Promise(r=>setTimeout(r,6000));
const out=await pg.evaluate(()=>{ const g=window.__g,S=g.S; g.startRun(777,0);
  const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
  const probe=()=>{ const ci=window.__city?window.__city():null; const cr=g.scene.children.find(o=>o.name==='cityRoot');
    let meshes=0, vis=0, bright=0; if(cr) cr.traverse(o=>{ if(o.isMesh){ meshes++; if(o.visible) vis++; } });
    const cks=g.chunks(); let strip=null, bars=0;
    for(const c of cks){ c.grp.traverse(o=>{ if(o.isMesh && o.material && o.material.isMeshBasicMaterial && o.material.color){ const col=o.material.color; if(col.b>0.8 && col.g>0.5 && col.r<0.3){ bars++; } } }); }
    return {s:+S.s.toFixed(0), lv:S.level+1, city:ci?ci.name:null, meshes, vis, basicCyanMeshes:bars, chunks:cks.length}; };
  const res=[]; let n=0;
  for(const t of [2600,5060,5360,6500]){ while(S.s<t && n++<40000){ S.invul=999; g.upd(1/60); } res.push(probe()); }
  return res; });
console.log(JSON.stringify(out,null,0));
await b.close(); process.exit(0);
