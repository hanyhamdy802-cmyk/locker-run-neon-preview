import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage(); await p.setViewport({width:450,height:800}); p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://127.0.0.1:8099/?test',{waitUntil:'load'});
const r=await p.evaluate(()=>{const G=__g;G.startRun(2,0);G.advance(600);const out=[];
 for(const c of G.chunks()) c.grp.traverse(o=>{ if(o.isMesh&&o.material&&o.material.map&&o.material.map.image&&o.material.map.image.width===512&&o.material.map.image.height===160){ o.geometry.computeBoundingBox(); const v=new G.THREE.Vector3(); o.geometry.boundingBox.getCenter(v); o.localToWorld(v); out.push(v.z); } });
 return out;});
console.log(JSON.stringify(r.slice(0,6)));
await p.evaluate(()=>{__g.startRun(2,0)});
let n=0; for(let t=0;t<260&&n<3;t++){ const d=await p.evaluate(()=>{const G=__g,S=G.S; for(const o of G.entities()) if(o.type!=='coin'&&o.type!=='pu') o.s=-1e4; S.over=false;S.run=true; G.upd(1/30); let best=1e9; const cp=G.camera.position, dir=new G.THREE.Vector3(); G.camera.getWorldDirection(dir);
 for(const c of G.chunks()) c.grp.traverse(o=>{ if(o.isMesh&&o.material&&o.material.map&&o.material.map.image&&o.material.map.image.width===512&&o.material.map.image.height===160){ o.geometry.computeBoundingBox(); const v=new G.THREE.Vector3(); o.geometry.boundingBox.getCenter(v); o.localToWorld(v); const w=v.clone().sub(cp); const al=w.dot(dir); if(al>16&&al<24&&w.length()<30) best=Math.min(best,al); } }); return best; });
 if(d<1e8){ await p.evaluate(()=>__g.render()); await p.screenshot({path:`/tmp/sign${n++}.png`}); for(let k=0;k<40;k++) await p.evaluate(()=>__g.upd(1/30)); } }
console.log('signshots',n);
await b.close();
EOF
python3 - <<'EOF'
s=open('/home/'+__import__('os').environ.get('USER','')+'/v6/sign.mjs').read() if False else open('sign.mjs').read()
s=s.replace("await p.evaluate(()=>{__g.startRun(2,0)});
let n=0; for(let t=0;t<260&&n<3;t++){ const d=await p.evaluate(()=>{const G=__g,S=G.S; for(const o of G.entities()) if(o.type!=='coin'&&o.type!=='pu') o.s=-1e4; S.over=false;S.run=true; G.upd(1/30); let best=1e9; const cp=G.camera.position, dir=new G.THREE.Vector3(); G.camera.getWorldDirection(dir);
 for(const c of G.chunks()) c.grp.traverse(o=>{ if(o.isMesh&&o.material&&o.material.map&&o.material.map.image&&o.material.map.image.width===512&&o.material.map.image.height===160){ o.geometry.computeBoundingBox(); const v=new G.THREE.Vector3(); o.geometry.boundingBox.getCenter(v); o.localToWorld(v); const w=v.clone().sub(cp); const al=w.dot(dir); if(al>16&&al<24&&w.length()<30) best=Math.min(best,al); } }); return best; });
 if(d<1e8){ await p.evaluate(()=>__g.render()); await p.screenshot({path:`/tmp/sign${n++}.png`}); for(let k=0;k<40;k++) await p.evaluate(()=>__g.upd(1/30)); } }
console.log('signshots',n);
await b.close();","""await p.evaluate(()=>{__g.startRun(2,0)});
let n=0; for(let t=0;t<260&&n<3;t++){ const d=await p.evaluate(()=>{const G=__g,S=G.S; for(const o of G.entities()) if(o.type!=='coin'&&o.type!=='pu') o.s=-1e4; S.over=false;S.run=true; G.upd(1/30); let best=1e9; const cp=G.camera.position, dir=new G.THREE.Vector3(); G.camera.getWorldDirection(dir);
 for(const c of G.chunks()) c.grp.traverse(o=>{ if(o.isMesh&&o.material&&o.material.map&&o.material.map.image&&o.material.map.image.width===512&&o.material.map.image.height===160){ o.geometry.computeBoundingBox(); const v=new G.THREE.Vector3(); o.geometry.boundingBox.getCenter(v); o.localToWorld(v); const w=v.clone().sub(cp); const al=w.dot(dir); if(al>16&&al<24&&w.length()<30) best=Math.min(best,al); } }); return best; });
 if(d<1e8){ await p.evaluate(()=>__g.render()); await p.screenshot({path:`/tmp/sign${n++}.png`}); for(let k=0;k<40;k++) await p.evaluate(()=>__g.upd(1/30)); } }
console.log('signshots',n);
await p.evaluate(()=>{__g.startRun(2,0)});
let n=0; for(let t=0;t<260&&n<3;t++){ const d=await p.evaluate(()=>{const G=__g,S=G.S; for(const o of G.entities()) if(o.type!=='coin'&&o.type!=='pu') o.s=-1e4; S.over=false;S.run=true; G.upd(1/30); let best=1e9; const cp=G.camera.position, dir=new G.THREE.Vector3(); G.camera.getWorldDirection(dir);
 for(const c of G.chunks()) c.grp.traverse(o=>{ if(o.isMesh&&o.material&&o.material.map&&o.material.map.image&&o.material.map.image.width===512&&o.material.map.image.height===160){ o.geometry.computeBoundingBox(); const v=new G.THREE.Vector3(); o.geometry.boundingBox.getCenter(v); o.localToWorld(v); const w=v.clone().sub(cp); const al=w.dot(dir); if(al>16&&al<24&&w.length()<30) best=Math.min(best,al); } }); return best; });
 if(d<1e8){ await p.evaluate(()=>__g.render()); await p.screenshot({path:`/tmp/sign${n++}.png`}); for(let k=0;k<40;k++) await p.evaluate(()=>__g.upd(1/30)); } }
console.log('signshots',n);
await b.close();""")
open('sign.mjs','w').write(s)
