import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5135, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,4000));
for (const t of [100,216]) {
  const info=await pg.evaluate((t)=>{ const g=window.__g,S=g.S; g.startRun(10101,0);
    const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
    let n=0; while(S.s<t && n++<40000){ S.invul=999; g.upd(1/60); } S.invul=999; S.paused=true;
    if(window.__composer)window.__composer.render();else g.renderer.render(g.scene,g.camera);
    const pp={x:g.player.matrixWorld.elements[12],y:g.player.matrixWorld.elements[13],z:g.player.matrixWorld.elements[14]};
    const red=[]; g.scene.traverse(o=>{ if(!o.isMesh||!o.visible) return; const m=o.material; if(!m) return;
      const hex=m.color?m.color.getHexString():''; const em=m.emissive?m.emissive.getHexString():'';
      const r=parseInt(hex.slice(0,2),16)||0, gg=parseInt(hex.slice(2,4),16)||0, r2=em.length===6?parseInt(em.slice(0,2),16):0, g2=em.length===6?parseInt(em.slice(2,4),16):0;
      if(!((r>120&&gg<90)||(r2>120&&g2<90))) return;
      const e=o.matrixWorld.elements; const d=Math.hypot(e[12]-pp.x,e[14]-pp.z);
      if(d<9) red.push({hex,em,d:+d.toFixed(1),y:+e[13].toFixed(2),geo:o.geometry.type,name:o.name||'',op:m.opacity,blend:m.blending}); });
    red.sort((a,b)=>a.d-b.d);
    const ents=g.entities().filter(e=>e.type!=='coin'&&Math.abs(e.s-S.s)<40).map(e=>e.type+':'+Math.round(e.s)+':L'+e.lane);
    return {s:+S.s.toFixed(0), shield:+(S.pu.shield||0), invul:+(S.invul||0), redNear:red.slice(0,6), ahead:ents.slice(0,6)}; }, t);
  console.log('AT'+t, JSON.stringify(info));
  await pg.screenshot({path:'/downloads/red-'+t+'.png'});
}
await b.close(); srv.close(); process.exit(0);
