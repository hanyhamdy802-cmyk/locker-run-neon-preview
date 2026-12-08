import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:60000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
console.log(JSON.stringify(await pg.evaluate(()=>{
  const cam=window.__dbg.composer.passes[0].camera; let scene=cam; while(scene.parent) scene=scene.parent;
  const out=[];
  scene.traverse(o=>{
    if(o.isSkinnedMesh){
      const bones=o.skeleton?o.skeleton.bones:[];
      let mn={x:1e9,y:1e9,z:1e9},mx={x:-1e9,y:-1e9,z:-1e9};
      for(const bn of bones){ const e=bn.matrixWorld.elements; mn.x=Math.min(mn.x,e[12]);mn.y=Math.min(mn.y,e[13]);mn.z=Math.min(mn.z,e[14]); mx.x=Math.max(mx.x,e[12]);mx.y=Math.max(mx.y,e[13]);mx.z=Math.max(mx.z,e[14]); }
      let p=o,chain=[]; while(p&&p!==scene){chain.push(p.name||p.type);p=p.parent;}
      out.push({name:o.name||'(anon)',vis:o.visible,mat:o.material&&o.material.name,bones:bones.length,
        y:[+mn.y.toFixed(2),+mx.y.toFixed(2)],z:[+mn.z.toFixed(2),+mx.z.toFixed(2)],chain:chain.slice(0,6).join('<')});
    }
  });
  return {count:out.length, meshes:out.slice(0,10), avatarUuid:window.__rider.avatar.uuid, avatarModelUuid:window.__avatarModel&&window.__avatarModel.uuid};
})));
b.disconnect();
