import { buildShape, ACCEPTED, requiredRadius } from './src/api/shapes.js';
const out = [];
for (const name of ACCEPTED) {
  for (const v of [24, 30, 38]) {
    const s = buildShape(name, { startS: 100, speed: v });
    out.push({ name, v, req: s.requiredRadius, minR: Number.isFinite(s.minRadius) ? +s.minRadius.toFixed(1) : null, len: Math.round(s.length), pts: s.points, clamped: s.clamped, ok: s.ok, meshes: s.group.children.length });
  }
}
// a rejected shape must throw
let rej = 'no-throw';
try { buildShape('kicker', { speed: 24 }); } catch (e) { rej = String(e.message).slice(0, 60); }
console.log(JSON.stringify({ rows: out, rej, req: [requiredRadius(20), requiredRadius(24), requiredRadius(30), requiredRadius(38)] }, null, 1));
