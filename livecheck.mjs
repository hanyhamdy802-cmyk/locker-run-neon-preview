import puppeteer from 'puppeteer-core';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:600000});
const pg=(await b.pages()).find(p=>p.url().includes('locker-run-neon-preview'));
await pg.reload({waitUntil:'load',timeout:60000});
await pg.evaluate(()=>{window.__outlineOn=false;if(window.__dbg){window.__dbg.bloomPass.enabled=false;window.__dbg.renderer.setSize(8,8);window.__dbg.composer.setSize(8,8);}});
const src=await pg.evaluate(()=>[...document.querySelectorAll('script[src]')].map(s=>s.src.split('/').pop()));
console.log('scripts',JSON.stringify(src));
await pg.evaluate(()=>{try{window.__startLevel(1);}catch(e){}});
try{await pg.waitForFunction(()=>(window.__avatar&&window.__avatar.ready)||window.__playerPartsErr,{timeout:70000,polling:500});}catch(e){console.log('NOT READY');}
console.log('state',JSON.stringify(await pg.evaluate(()=>({parts:window.__playerParts||null,perr:window.__playerPartsErr||null,clips:(window.__runMode&&window.__runMode.clips)||null,av:!!(window.__avatar&&window.__avatar.ready)}))));
b.disconnect();process.exit(0);
