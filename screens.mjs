import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage(); await p.setViewport({width:450,height:800}); p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://127.0.0.1:8099/?test',{waitUntil:'load'});
await p.evaluate(()=>{localStorage.setItem('lr6cp','3');localStorage.setItem('lr6wallet','320');__g.ui.apply()});
const sh=async n=>{await p.screenshot({path:`/tmp/scr_${n}.png`})};
await sh('menu');
for(const [id,n] of [['bHow','how'],['bSet','settings'],['bCred','credits'],['bPriv','privacy']]){ await p.click('#'+id); await sh(n); await p.click('#pBack'); }
await p.click('#bLang'); await sh('menu_en'); await p.click('#bLang');
// L1 hud closeup
await p.click('#go'); await p.evaluate(()=>{for(const o of __g.entities()) if(o.type!=='coin'&&o.type!=='pu') o.s=-1e4; for(let i=0;i<150;i++){__g.upd(1/30)} __g.step(1/30)}); await sh('l1');
await p.screenshot({path:'/tmp/hud_l1.png',clip:{x:0,y:0,width:450,height:140}});
// results
await p.evaluate(()=>{const S=__g.S;S.coins=52;S.s=1720;S.level=1;S.lane=0; for(const o of __g.entities()) if(o.type==='block'||o.type==='wall'||o.type==='bar'||o.type==='mover'){o.s=S.s+0.5;o.lane=0;o.x=0;} });
await p.evaluate(()=>{__g.upd(1/30);__g.upd(1/30)}); await new Promise(r=>setTimeout(r,900)); await sh('results');
await p.click('#bMenu'); await sh('menu_after');
console.log(await p.evaluate(()=>JSON.stringify({w:localStorage.getItem('lr6wallet'),cp:localStorage.getItem('lr6cp')})));
await b.close();
