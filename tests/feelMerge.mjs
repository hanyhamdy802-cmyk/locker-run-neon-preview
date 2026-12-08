// Merge feelTests fragments (cam / clear / read_<seeds>) into one result and build the rows.
import { save } from './lib.mjs';
import { buildRows } from './feelRows.mjs';
import fs from 'fs';
const dir = 'reports/results/feelParts';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));
const res = {};
const reads = [];
for (const f of files) {
  const part = JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8'));
  if (f.startsWith('read_')) { reads.push(part.read || part); continue; }
  Object.assign(res, part);
}
if (reads.length) {
  const all = reads.flatMap(r => r.perSeed || []);
  const worst = reads.flatMap(r => r.worst || []).sort((a, b) => (a.dist / a.speed) - (b.dist / b.speed)).slice(0, 3);
  res.read = {
    perSeed: all, seeds: reads.reduce((s, r) => s + (r.seeds || 0), 0),
    gate: reads[reads.length - 1].gate, n: reads.reduce((s, r) => s + r.n, 0), fails: reads.reduce((s, r) => s + r.fails, 0),
    minRatio: Math.min(...reads.map(r => r.minRatio)), minDist: Math.min(...reads.map(r => r.minDist)), worst,
  };
}
const rows = buildRows(res);
save('feelTests', rows, { parts: files.sort() });
console.log('merged parts:', files.sort().join(' '), '| seeds', res.read?.seeds, '| obstacles', res.read?.n);
