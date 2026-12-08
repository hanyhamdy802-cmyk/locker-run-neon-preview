import { open } from './lib.mjs';
const { b, p } = await open({ q: 'LOW' });
const out = await p.evaluate(() => {
  __g.startRun(77, 1005); __g.ensure(4000); __g.advance(1010);
  const es = __g.entities();
  return { total: es.length, chunks: __g.chunks().length, sRange: es.length ? [Math.min(...es.map(e => e.s)), Math.max(...es.map(e => e.s))] : null, types: [...new Set(es.map(e => e.type))], S: __g.S.s };
});
console.log(JSON.stringify(out));
await b.close();
