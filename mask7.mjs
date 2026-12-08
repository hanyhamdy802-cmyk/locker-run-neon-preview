import puppeteer from 'puppeteer-core';import http from 'http';import fs from 'fs';import path from 'path';
const PORT=5187, ROOT=path.resolve('dist');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':M[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(PORT);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,hasTouch:true,isMobile:true});
await pg.goto('http://localhost:'+PORT+'/?test=1',{waitUntil:'load'});
await pg.waitForFunction(()=>window.__g && window.__avatar && window.__avatar.ready,{timeout:60000});
await new Promise(r=>setTimeout(r,3000));
const out=await pg.evaluate(()=>{ const g=window.__g, T=window.__THREE, rt=window.__outline.rt, scene=g.scene;
  const rd=()=>{ const buf=new Uint8Array(rt.width*rt.height*4); g.renderer.readRenderTargetPixels(rt,0,0,rt.width,rt.height,buf); let n=0; for(let i=0;i<buf.length;i+=4) if(buf[i]>8) n++; return n; };
  const pass = window.__composer.passes[0]; const cam = pass.camera;
  const av = window.__avatarModel || g.avatar || null;
  const rnd=(fn)=>{ const prev=g.renderer.getRenderTarget(); g.renderer.setRenderTarget(rt); g.renderer.setClearColor(0x000000,1); g.renderer.clear(); fn(); const n=rd(); g.renderer.setRenderTarget(prev||null); return n; };
  const ov = new T.MeshBasicMaterial({color:0xffffff, fog:false});
  // 1: hide every root child that is not an ancestor of the avatar model
  const avChain = ()=>{ const keep=new Set(); for(let o=av;o;o=o.parent) keep.add(o); return keep; };
  const avHide = rnd(()=>{ const keep=avChain(); const hid=[]; for(const c of scene.children){ if(!keep.has(c)&&c.visible){c.visible=false;hid.push(c);} }
    const o=scene.overrideMaterial, bg=scene.background; scene.overrideMaterial=ov; scene.background=null;
    g.renderer.render(scene,cam); for(const c of hid)c.visible=true; scene.overrideMaterial=o; scene.background=bg; });
  // 2: dedicated camera clone limited to layer 1 (the avatar's layer)
  const cam2 = cam.clone(); cam2.layers.set(1);
  const layerCam = rnd(()=>{ const o=scene.overrideMaterial, bg=scene.background; scene.overrideMaterial=ov; scene.background=null; g.renderer.render(scene,cam2); scene.overrideMaterial=o; scene.background=bg; });
  // 3: plain avatar-only render with its own materials (no override) on layer-1 camera
  const layerPlain = rnd(()=>{ g.renderer.render(scene,cam2); });
  // structure facts
  const skinned=[]; scene.traverse(o=>{ if(o.isSkinnedMesh) skinned.push(o.layers.mask); });
  let inPlayer=0; try{ g.player.traverse(o=>{ if(o.isSkinnedMesh) inPlayer++; }); }catch(e){}
  let inAv=0; try{ av.traverse(o=>{ if(o.isSkinnedMesh) inAv++; }); }catch(e){}
  return {avHide, layerCam, layerPlain, skinnedN: skinned.length, skinnedMasks: Array.from(new Set(skinned)), inPlayer, inAv,
    avParentIsScene: av && av.parent===scene, playerIsSceneChild: g.player && g.player.parent===scene, camMask: cam.layers.mask, cam2Mask: cam2.layers.mask}; });
console.log(JSON.stringify(out));
await b.close(); srv.close(); process.exit(0);
