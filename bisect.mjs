import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5103, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
async function run(target,box){
  const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
  await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
  await pg.waitForFunction(()=>window.__g,{timeout:40000}); await new Promise(r=>setTimeout(r,6000));
  const out=await pg.evaluate(({target,box})=>{ const g=window.__g,S=g.S,T=window.__THREE; g.startRun(777,0);
    let n=0; while(S.s<target && n++<40000){ S.invul=999; g.upd(1/60); }
    const bn=document.getElementById('banner'); if(bn){bn.classList.remove('show');bn.style.display='none';} const bt=document.getElementById('boot'); if(bt) bt.classList.add('hidden');
    const gl=g.renderer.getContext(); const H=g.renderer.domElement.height, W=g.renderer.domElement.width;
    const sx=W/390, sy=H/844;
    const px=(x,y)=>{ const bb=new Uint8Array(4); gl.readPixels(Math.round(x*sx), Math.round(H-y*sy),1,1,gl.RGBA,gl.UNSIGNED_BYTE,bb); return [bb[0],bb[1],bb[2]]; };
    const render=()=>{ if(window.__composer){window.__composer.render();}else{g.renderer.render(g.scene,g.camera);} };
    // brightest pixel in the given box
    render(); let best={v:-1,x:box[0],y:box[1]};
    for(let y=box[1];y<box[3];y+=6) for(let x=box[0];x<box[2];x+=6){ const c=px(x,y); const v=c[0]+c[1]+c[2]; if(v>best.v) best={v,x,y,c}; }
    const base=px(best.x,best.y);
    const cr=g.scene.children.find(o=>o.name==='cityRoot'); const meshes=[];
    if(cr) cr.traverse(o=>{ if(o.isMesh) meshes.push(o); });
    const res=[];
    for(const m of meshes){ m.visible=false; render(); const c=px(best.x,best.y); m.visible=true;
      res.push({d:(base[0]+base[1]+base[2])-(c[0]+c[1]+c[2]), name:m.name||'', mat:m.material&&m.material.type, col:m.material&&m.material.color?'#'+m.material.color.getHexString():'', tris:m.geometry&&m.geometry.index?m.geometry.index.count/3:(m.geometry&&m.geometry.attributes.position?m.geometry.attributes.position.count/3:0), pos:m.position.toArray().map(v=>+v.toFixed(1)), scale:m.scale.toArray().map(v=>+v.toFixed(1))}); }
    render();
    return {s:+S.s.toFixed(0), lv:S.level+1, pixel:[best.x,best.y], base, meshes:meshes.length, res:res.sort((a,b)=>b.d-a.d).slice(0,6)};
  },{target,box});
  await pg.close(); return out;
}
console.log('L3 disc', JSON.stringify(await run(3600,[300,520,389,700])));
console.log('L5 slab', JSON.stringify(await run(9200,[250,400,389,540])));
await b.close(); srv.close(); process.exit(0);
