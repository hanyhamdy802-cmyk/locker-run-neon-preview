import fs from 'node:fs';
const STAMP = new Date().toISOString().slice(5,16).replace(/[-:T]/g,'') + '-' + Math.random().toString(36).slice(2,4);

/* City modules (2026-12-08): the city agent hands over plain classic scripts that ride alongside the game bundle.
   They are not imported by main.js, so vite never emits a tag for them: a file dropped in public/assets/ is copied to
   dist/assets/ but nothing in the page loads it. The published index.html carried that tag by hand, so every rebuild
   silently dropped it and the city vanished from the page. The tag is appended here instead, right after the game
   module, so a build can never lose it. Only the game page gets the tags; preview.html is the character page. */
const cityTags = () => { const dir = 'public/assets'; if (!fs.existsSync(dir)) return ''; return fs.readdirSync(dir).filter(f => /\.js$/.test(f)).sort().map(f => `<script src="assets/${f}"></script>`).join('\n  '); };
const cityModuleTags = () => ({ name: 'city-module-tags', apply: 'build',
  transformIndexHtml(html, ctx) {
    /* this hook runs after vite has rewritten the game tag to its hashed asset, so the page is identified by its own
       filename, not by the src it no longer carries */
    if (ctx && ctx.filename && !/index\.html$/.test(ctx.filename)) return html;
    const tags = cityTags(); if (!tags) return html;
    const m = html.match(/<script type="module"[^>]*src="[^"]*"[^>]*><\/script>/);
    if (m) { const i = html.indexOf(m[0]) + m[0].length; return html.slice(0, i) + '\n  ' + tags + html.slice(i); }
    return html.replace('</body>', '  ' + tags + '\n</body>');
  } });

export default { base:'./', define:{ __BUILD__: JSON.stringify(STAMP) }, plugins:[cityModuleTags()], build:{target:'es2020', rollupOptions:{ input:{ main:'index.html', preview:'preview.html' } }} }
