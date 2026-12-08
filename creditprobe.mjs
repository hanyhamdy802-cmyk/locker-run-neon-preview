import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9222',defaultViewport:null,protocolTimeout:120000});
const pg=await b.newPage();
const reqs=[], errs=[];
pg.on('request',r=>{const u=r.url(); if(/\.(glb|gltf|bin|png|jpg)(\?|$)/i.test(u)) reqs.push(u);});
pg.on('pageerror',e=>errs.push(String(e)));
await pg.setCacheEnabled(false);
await pg.goto('https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/index.html?cb='+Date.now(),{waitUntil:'load',timeout:60000});
const build=await pg.evaluate(()=>[...document.scripts].map(s=>s.src).filter(s=>/main-/.test(s)).join(','));
// 1. the credits panel, as a person sees it from the menu
await pg.click('#bCred').catch(()=>{});
await new Promise(r=>setTimeout(r,600));
const creds=await pg.evaluate(()=>{const t=document.getElementById('pTitle'), b=document.getElementById('pBody');
  return {shown:!document.getElementById('panel').classList.contains('hidden'), title:t&&t.innerText, body:b&&b.innerText, html:b&&b.innerHTML};});
// does the credits panel link resolve?
const licHref=await pg.evaluate(()=>{const a=document.querySelector('#pBody a');return a?a.getAttribute('href'):null;});
let licStatus=null;
if(licHref){const r=await pg.evaluate(async(h)=>{try{const x=await fetch(h,{cache:'no-store'});return x.status+' '+x.headers.get('content-type');}catch(e){return 'ERR '+e;}},licHref);licStatus=r;}
await pg.click('#pBack').catch(()=>{});
// 2. play, and watch which model files the page actually fetches
await pg.click('#go').catch(()=>{});
await new Promise(r=>setTimeout(r,12000));
const state=await pg.evaluate(()=>({s:window.__g?+window.__g.S.s.toFixed(1):null, over:window.__g?window.__g.S.over:null,
  avatarReady:!!(window.__avatar&&window.__avatar.ready)}));
console.log('bundle='+build);
console.log('credits='+JSON.stringify(creds));
console.log('licHref='+licHref+' status='+licStatus);
console.log('modelRequests='+JSON.stringify(reqs));
console.log('state='+JSON.stringify(state));
console.log('pageerrors='+JSON.stringify(errs));
b.disconnect();process.exit(0);
