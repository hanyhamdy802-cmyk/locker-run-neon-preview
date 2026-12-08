import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:120000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
const r=await pg.evaluate(()=>{
  const a=window.__avatar; if(!a) return 'no avatar';
  const info={keys:Object.keys(a).slice(0,25), isObject3D:!!(a.isObject3D), type:a.type};
  const root=a.isObject3D?a:(a.model||a.root||a.group||a.obj||null);
  if(root){ const lines=[]; const walk=(o,d)=>{ if(!o||!o.children||d>3) return; lines.push(' '.repeat(d*2)+o.type+' '+(o.name||'-')+' y='+(o.position?o.position.y.toFixed(2):'?')+' sy='+(o.scale?o.scale.y.toFixed(2):'?')+' rx='+(o.rotation?o.rotation.x.toFixed(2):'?')); for(const c of o.children) walk(c,d+1); }; walk(root,0);
    const bones=[]; root.traverse(o=>{ if(o.isBone) bones.push(o.name); });
    info.lines=lines.slice(0,30); info.bones=bones.length; info.boneNames=bones.slice(0,40); info.rootType=root.type+' '+(root.name||''); }
  info.rider=window.__rider?Object.keys(window.__rider):null;
  info.winKeys=Object.keys(window).filter(k=>/slide|rider|avatar|run|char/i.test(k));
  return info;
});
console.log(JSON.stringify(r,null,1)); b.disconnect();
