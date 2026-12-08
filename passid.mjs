import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:200000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
const out=await pg.evaluate(()=>{
  const comp=window.__dbg.composer;
  return comp.passes.map((p,i)=>({i, cls:p.constructor.name, hasMat:!!p.material, fs:p.material&&p.material.fragmentShader?p.material.fragmentShader.replace(/\s+/g,' ').slice(0,300):null, uniforms:p.material&&p.material.uniforms?Object.keys(p.material.uniforms).join(','):null}));
});
for(const p of out) console.log(p.i, p.cls, '|', p.uniforms||'-', '|', (p.fs||'-').slice(0,240));
b.disconnect();process.exit(0);
