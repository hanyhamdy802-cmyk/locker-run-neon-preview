import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:60000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
console.log(JSON.stringify(await pg.evaluate(()=>{
  const S=window.__g.S,g=window.__g,av=window.__rider.avatar,cl=window.__rider.charLean;
  window.__startLevel(1); S.paused=true;
  const tree=[]; const walk=(o,d)=>{ if(d>2) return; tree.push(' '.repeat(d*2)+o.type+' "'+(o.name||'')+'" vis='+o.visible+' kids='+o.children.length); for(const c of o.children) walk(c,d+1); }; walk(av,0);
  const hips=[]; av.traverse(o=>{ if(o.name&&o.name.includes('Hips')){ const e=o.matrixWorld.elements; let p=o.parent,chain=[]; while(p&&p!==av){chain.push(p.name||p.type);p=p.parent;} hips.push({name:o.name,y:+e[13].toFixed(2),chain:chain.join('<')}); } });
  const box=()=>{ const THREEB=window.__rider.avatar; let mn=1e9,mx=-1e9; av.traverse(o=>{ if(o.isSkinnedMesh||o.isMesh){ if(!o.visible) return; const e=o.matrixWorld.elements; } }); return null; };
  const meshes=[]; av.traverse(o=>{ if(o.isSkinnedMesh||o.isMesh){ meshes.push({n:o.name,t:o.type,vis:o.visible,mat:o.material&&o.material.name,skel:o.skeleton?o.skeleton.bones.length:0}); } });
  /* measure the visible skinned mesh bbox from its skeleton bones' world positions */
  const bbox=()=>{ let mn={x:1e9,y:1e9,z:1e9},mx={x:-1e9,y:-1e9,z:-1e9}; av.traverse(o=>{ if(o.isBone){ const e=o.matrixWorld.elements; mn.x=Math.min(mn.x,e[12]);mn.y=Math.min(mn.y,e[13]);mn.z=Math.min(mn.z,e[14]); mx.x=Math.max(mx.x,e[12]);mx.y=Math.max(mx.y,e[13]);mx.z=Math.max(mx.z,e[14]); } }); return {yMin:+mn.y.toFixed(2),yMax:+mx.y.toFixed(2),zMin:+mn.z.toFixed(2),zMax:+mx.z.toFixed(2),xSpread:+(mx.x-mn.x).toFixed(2)}; };
  const stand=bbox();
  for(let i=0;i<10;i++){S.paused=false;S.invul=1e9;S.slide=1.0;g.upd(1/12);S.paused=true;}
  const slid=bbox();
  return {tree:tree.slice(0,18), hips, meshes:meshes.slice(0,6), stand, slid, clChildren:cl.children.map(c=>c.type+' '+(c.name||'')), clKids:cl.children.length};
})));
b.disconnect();
