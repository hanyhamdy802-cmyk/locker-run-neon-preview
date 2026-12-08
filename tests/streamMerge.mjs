// streamMerge: combine sliced streamTests parts (each a separate page load, same commit) into one streamTests.json.
import fs from 'fs';
import { save } from './lib.mjs';
import { buildRows } from './streamRows.mjs';
const dir = 'reports/results/streamParts';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort((a, b) => (+a.split('-')[0]) - (+b.split('-')[0]));
if (!files.length) { console.log('no parts'); process.exit(1); }
const parts = files.map(f => JSON.parse(fs.readFileSync(dir + '/' + f)));
const max = (k) => Math.max(...parts.map(x => x.res[k] ?? -1e9));
const min = (k) => Math.min(...parts.map(x => x.res[k] ?? 1e9));
const sum = (k) => parts.reduce((a, x) => a + (x.res[k] || 0), 0);
const first = (k) => parts.map(x => x.res[k]).find(v => v !== null && v !== undefined && !(Array.isArray(v) && !v.length) && !(typeof v === 'object' && v && !Object.keys(v).length)) ?? null;
const res = {
  frames: sum('frames'), noMeshAhead: sum('noMeshAhead'), noMeshFirst: first('noMeshFirst'), nearestAheadMax: max('nearestAheadMax'),
  minCover: min('minCover'), maxCover: max('maxCover'), coverShort: sum('coverShort'), minBehind: min('minBehind'),
  maxJump: max('maxJump'), maxJumpExcess: max('maxJumpExcess'),
  jumpWorst: parts.map(x => x.res.jumpWorst).filter(Boolean).sort((a, b) => (b.jump - b.allow) - (a.jump - a.allow))[0] ?? null,
  rebases: parts.flatMap(x => x.res.rebases || []), rebaseJump: max('rebaseJump'), rebaseJumpExcess: max('rebaseJumpExcess'),
  direct: parts.flatMap(x => x.res.direct || []), maxS: max('maxS'), pointsMax: max('pointsMax'),
  moverLost: sum('moverLost'), moverLostFirst: first('moverLostFirst'), alloc: sum('alloc'), allocFrames: first('allocFrames'),
  what: parts.flatMap(x => x.res.what || []),
  srcDelta: parts.reduce((a, x) => { for (const [k, v] of Object.entries(x.res.srcDelta || {})) a[k] = (a[k] || 0) + v; return a; }, {}),
  createdAtWarm: first('createdAtWarm'), createdFinal: first('createdFinal'), geomAtWarm: first('geomAtWarm'), geomFinal: first('geomFinal'),
  renderMax: max('renderMax'), freezes: sum('freezes'), freezeFirst: first('freezeFirst'),
  freezeSlowest: parts.map(x => x.res.freezeSlowest).filter(Boolean).sort((a, b) => b.ms - a.ms)[0] ?? null,
  geomMax: max('geomMax'), texMax: max('texMax'), level: max('level'), AHEAD: first('AHEAD'), warm: first('warm'),
  stoppedEarly: parts.some(x => x.res.stoppedEarly), lateFallbacks: first('lateFallbacks'), seedRetries: first('seedRetries'),
};
const ctx = { SEED: parts[0].ctx.SEED, RENDER_EVERY: parts[0].ctx.RENDER_EVERY, REBASE_AT: parts[0].ctx.REBASE_AT };
const { rows, lab } = buildRows(res, ctx);
for (const r of rows) console.log(r.status.padEnd(8), r.name, '|', r.worst.slice(0, 260));
save('streamTests', rows, { label: lab, slices: parts.map(p => `${p.tag} (${p.res.frames} frames, ${Math.round(p.res.maxS)} m${p.res.stoppedEarly ? ', time cap' : ''})`) });
