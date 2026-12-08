// langTests: the EN/عربي button, both ways. Every visible text must switch; dir must flip.
import { open, save, row } from './lib.mjs';
const { b, p } = await open({ w: 1080, h: 1920 });
const AR = /[\u0600-\u06FF]/, LAT = /[A-Za-z]/;
const rows = [];
const shot = (n) => p.screenshot({ path: `/downloads/shots/${n}.png` });
const setLang = async (l) => { await p.evaluate((l) => { localStorage.setItem('lr6lang', l); location.reload(); }, l); await p.waitForFunction(() => window.__g); await new Promise(r => setTimeout(r, 800)); };
const dump = (sel) => p.evaluate((sel) => {
  const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('.hidden'); };
  const out = { lang: document.documentElement.lang, dir: document.documentElement.dir, items: [], text: '' };
  const root = sel ? document.querySelector(sel) : document;
  if (!root) return out;
  root.querySelectorAll('[data-t]').forEach(e => { if (vis(e)) out.items.push({ k: e.dataset.t, t: e.textContent.trim() }); });
  if (sel) out.text = (root.innerText || '').replace(/\s+/g, ' ').trim();
  return out;
}, sel);

// 1. Arabic menu
await setLang('ar');
let m = await dump('#start'); await shot('LANG_menu_ar_1080x1920');
const arMissing = m.items.filter(i => !AR.test(i.t)).map(i => i.k + '=' + i.t);
rows.push(row('langTests', 'L1_menu_arabic', 'default lang ar: dir=rtl, every visible data-t label in Arabic', `lang=${m.lang} dir=${m.dir} labels=${m.items.length} not-arabic=[${arMissing.join(', ')}]`, m.lang === 'ar' && m.dir === 'rtl' && arMissing.length === 0));
// 2. English menu after pressing the button
await p.click('#bLang'); await new Promise(r => setTimeout(r, 500));
m = await dump('#start'); await shot('LANG_menu_en_1080x1920');
const enAr = m.items.filter(i => AR.test(i.t)).map(i => i.k + '=' + i.t);
const enMissing = m.items.filter(i => !LAT.test(i.t)).map(i => i.k);
rows.push(row('langTests', 'L2_button_switches_to_english', 'pressing #bLang: dir=ltr, no Arabic left in any visible label', `lang=${m.lang} dir=${m.dir} labels=${m.items.length} arabic-left=[${enAr.join(', ')}] empty=[${enMissing.join(', ')}]`, m.lang === 'en' && m.dir === 'ltr' && enAr.length === 0 && enMissing.length === 0));

// 3. panels, both ways
const panels = [['#bHow', 'how'], ['#bSet', 'settings'], ['#bCred', 'credits'], ['#bPriv', 'privacy']];
const bad = [];
for (const l of ['en', 'ar']) {
  await setLang(l);
  for (const [btn, name] of panels) {
    await p.evaluate(() => document.querySelector('#start') && document.querySelector('#start').classList.remove('hidden'));
    await p.click(btn); await new Promise(r => setTimeout(r, 350));
    const d = await dump('#panel');
    const wrong = l === 'en' ? d.text.match(AR) : (d.items.filter(i => !AR.test(i.t)).map(i => i.k));
    const isWrong = l === 'en' ? !!wrong : (wrong && wrong.length > 0);
    if (isWrong || d.dir !== (l === 'ar' ? 'rtl' : 'ltr')) bad.push(`${l}/${name}:dir=${d.dir}${l === 'en' ? ' arabic=' + (d.text.match(/[\u0600-\u06FF][^]{0,20}/) || [''])[0] : ' not-ar=' + JSON.stringify(wrong)}`);
    if (l === 'en' && name === 'credits') await shot('LANG_credits_en_1080x1920');
    if (l === 'ar' && name === 'credits') await shot('LANG_credits_ar_1080x1920');
    if (l === 'en' && name === 'how') await shot('LANG_how_en_1080x1920');
    if (l === 'ar' && name === 'how') await shot('LANG_how_ar_1080x1920');
    await p.click('#pBack'); await new Promise(r => setTimeout(r, 250));
  }
}
rows.push(row('langTests', 'L3_panels_both_languages', 'How to Play / Settings / Credits / Privacy in both languages: right script, dir flips', `panels checked=${panels.length * 2} wrong=[${bad.join(' | ')}]`, bad.length === 0));

// 4. in-game HUD + banner + pause screen
const hud = [];
for (const l of ['en', 'ar']) {
  await setLang(l);
  await p.evaluate(() => { __g.startRun(7); }); await new Promise(r => setTimeout(r, 1200));
  const d = await p.evaluate(() => { const t = document.querySelector('#hud').innerText.replace(/\s+/g, ' '); return { t, banner: document.querySelector('#banner').innerText.replace(/\s+/g, ' '), dir: document.documentElement.dir }; });
  const okScript = l === 'en' ? !AR.test(d.t) : AR.test(d.t);
  const unit = l === 'en' ? /\bm\b/.test(d.t) : d.t.includes('م');
  if (!okScript || !unit || d.dir !== (l === 'ar' ? 'rtl' : 'ltr')) hud.push(`${l}: dir=${d.dir} hud="${d.t}" banner="${d.banner}"`);
  if (l === 'ar') await shot('LANG_hud_ar_1080x1920');
  if (l === 'en') await shot('LANG_hud_en_1080x1920');
  // pause screen
  await p.evaluate(() => { window.__g && (window.__g.S.paused = false); }); await p.evaluate(() => document.querySelector('#pbtn').click()); await new Promise(r => setTimeout(r, 400));
  const pz = await p.evaluate(() => ({ vis: !document.querySelector('#pauseScr').classList.contains('hidden'), t: document.querySelector('#pauseScr').innerText.replace(/\s+/g, ' ') }));
  const pzOk = pz.vis && (l === 'en' ? !AR.test(pz.t) : AR.test(pz.t));
  if (!pzOk) hud.push(`pause ${l}: vis=${pz.vis} "${pz.t}"`);
  if (l === 'ar') await shot('LANG_pause_ar_1080x1920');
  await p.evaluate(() => document.querySelector('#resume').click()); await new Promise(r => setTimeout(r, 200));
}
rows.push(row('langTests', 'L4_ingame_hud_and_pause', 'HUD score label + meter unit + pause screen follow the language; no mixed script', `checks 2 languages x (hud + pause); wrong=[${hud.join(' | ')}]`, hud.length === 0));

save('langTests', rows, { viewport: '1080x1920', shots: '/downloads/shots/LANG_*' });
await b.close();
