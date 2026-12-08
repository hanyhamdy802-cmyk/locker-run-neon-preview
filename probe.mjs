import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5123, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
pg.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,300)));
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,4000));
await pg.evaluate(()=>{ const g=window.__g; g.startRun(777,0); const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden'); });
const shells=await pg.evaluate(()=>{
  const out={shells:window.__shells, meshes:[]};
  window.__avatarModel.traverse(o=>{ if(o.isSkinnedMesh){ o.geometry.computeBoundingBox(); const b=o.geometry.boundingBox;
    out.meshes.push({n:o.name||'', g:[+(b.max.x-b.min.x).toFixed(3),+(b.max.y-b.min.y).toFixed(3)], s:[+o.scale.x.toFixed(3),+o.scale.y.toFixed(3),+o.scale.z.toFixed(3)],
      mw:[+o.matrixWorld.elements[0].toFixed(4),+o.matrixWorld.elements[5].toFixed(4)], col:o.material&&o.material.color?o.material.color.getHexString():'-', side:o.material?o.material.side:null, bones:o.skeleton?o.skeleton.bones.length:0, parent:o.parent&&o.parent.type+':'+(o.parent.name||'')}); }});
  return out; });
console.log('SHELLS',JSON.stringify(shells).slice(0,1800));
for (const target of [30,35,40]) {
  const info=await pg.evaluate((t)=>{ const g=window.__g,S=g.S; let n=0; while(S.s<t-0.4 && n++<20000){ S.invul=999; g.upd(1/60); } S.invul=999;
    if(window.__composer)window.__composer.render();else g.renderer.render(g.scene,g.camera);
    const pp={x:g.player.matrixWorld.elements[12], y:g.player.matrixWorld.elements[13], z:g.player.matrixWorld.elements[14]};
    const near=[];
    g.scene.traverse(o=>{ if(!o.visible||!o.isMesh) return; const m=o.material; if(!m||!m.color) return;
      const hex=m.color.getHexString(), em=m.emissive?m.emissive.getHexString():'';
      const r1=parseInt(hex.slice(0,2),16), g1=parseInt(hex.slice(2,4),16);
      const r2=em.length===6?parseInt(em.slice(0,2),16):0, g2=em.length===6?parseInt(em.slice(2,4),16):0;
      if(!((r1>140&&g1<120)||(r2>140&&g2<120))) return;
      const e=o.matrixWorld.elements; const d=Math.hypot(e[12]-pp.x, e[14]-pp.z);
      if(d<7) near.push({hex, em, d:+d.toFixed(2), y:+e[13].toFixed(2), geo:o.geometry.type, op:m.opacity, blend:m.blending, name:o.name||''});
    });
    return {s:+S.s.toFixed(1), shield:+S.pu.shield.toFixed(1), near:near.slice(0,10)}; }, target);
  console.log('AT',JSON.stringify(info));
  await pg.screenshot({path:'/downloads/probe-'+target+'.png'});
}
await b.close(); srv.close(); process.exit(0);
