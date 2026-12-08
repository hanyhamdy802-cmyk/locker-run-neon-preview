import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:60000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
console.log(JSON.stringify(await pg.evaluate(()=>{const av=window.__rider.avatar;const bones=[];av.traverse(o=>{if(o.isBone)bones.push(o.name+'|'+(o.isBone?'B':o.type))});return {n:bones.length,b:bones};})));
b.disconnect();
