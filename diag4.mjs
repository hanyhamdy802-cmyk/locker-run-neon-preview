import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:60000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
console.log(JSON.stringify(await pg.evaluate(()=>{
  const info=(o,label)=>{ if(!o) return label+': null';
    o.updateMatrixWorld(true);
    let mn={x:1e9,y:1e9,z:1e9},mx={x:-1e9,y:-1e9,z:-1e9},nb=0,nsm=0,nm=0,hf=null;
    o.traverse(c=>{ if(c.isBone){nb++; const e=c.matrixWorld.elements; mn.x=Math.min(mn.x,e[12]);mn.y=Math.min(mn.y,e[13]);mn.z=Math.min(mn.z,e[14]); mx.x=Math.max(mx.x,e[12]);mx.y=Math.max(mx.y,e[13]);mx.z=Math.max(mx.z,e[14]); if(c.name==='headfront')hf=[+e[12].toFixed(2),+e[13].toFixed(2),+e[14].toFixed(2)]; }
      if(c.isSkinnedMesh)nsm++; if(c.isMesh)nm++; });
    let p=o,chain=[]; while(p){chain.push((p.name||p.type));p=p.parent; if(chain.length>8)break;}
    return {label,type:o.type,uuid:o.uuid,vis:o.visible,bones:nb,skinned:nsm,meshes:nm,y:[+mn.y.toFixed(2),+mx.y.toFixed(2)],z:[+mn.z.toFixed(2),+mx.z.toFixed(2)],headfront:hf,chain:chain.join('<')};
  };
  const r=[info(window.__rider.avatar,'rider.avatar'),info(window.__rider.charLean,'charLean'),info(window.__avatarModel,'avatarModel')];
  const cam=window.__dbg.composer.passes[0].camera; let sc=cam; while(sc.parent)sc=sc.parent;
  r.push({label:'sceneRoot',type:sc.type,kids:sc.children.length});
  return r;
})));
b.disconnect();
