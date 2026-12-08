/* Road-shape interface (main 6:58).
   The road-design agent's generator is vendored unchanged in src/vendor/roadshapes.js; this file is the wrapper the
   game uses:

     buildShape(name, { startS, speed })  ->  { name, group, length, requiredRadius, clamped, designV, ok }

   `group` is a THREE.Group whose origin is the start of the shape, +Z forward, y = 0 at the road surface, so the caller
   only has to position and orient it on the track frame at `startS`.

   Mandatory rule (main 6:58): the corner radius has to grow with speed - R >= 120 m at 24 m/s, 200 m at 30 m/s,
   300 m at 38 m/s. It is a function of speed, not a constant: `requiredRadius(speed)`. Any arc in the chosen shape
   tighter than that is flattened to exactly that radius, and `clamped` says whether that happened.
*/
import * as THREE from 'three';
import { SHAPES, profile, path, bankAt, BASE_W } from '../vendor/roadshapes.js';

/* the seven shapes the road agent kept; the four it rejected (crest, dip, kicker, plaza) are not exported at all,
   so nothing in the game can accidentally use one */
export const ACCEPTED = ['tunnel', 'split', 'sweeper', 'pinch', 'slalom', 'elevated', 'descent'];

export function requiredRadius(speed) {
  if (speed <= 24) return 120;
  if (speed <= 30) return 200;
  return 300;
}

function defOf(name) {
  /* the four rejected shapes are still present in the vendored generator, so the accepted list is enforced here:
     nothing in the game can reach crest, dip, kicker or plaza */
  if (ACCEPTED.indexOf(name) < 0) throw new Error('buildShape: "' + name + '" is not an accepted shape (accepted: ' + ACCEPTED.join(', ') + ')');
  const d = SHAPES.find(s => s.id === name);
  if (!d) throw new Error('buildShape: "' + name + '" missing from the vendored generator');
  return d;
}

const _up = new THREE.Vector3(0, 1, 0);

export function buildShape(name, opts = {}) {
  const { startS = 0, speed = 24, color = 0x24262f, accent = 0xb0763a, frames = null } = opts;
  /* `frames(s)` returns the game's own track frame { p, F, R, U } at world metre s. When it is supplied the shape is
     laid on the real road: the ribbon is skipped (a second road surface would z-fight the generated one and drift off it
     where the shape curves) and only the shape's features are placed, following the real centreline. */
  const onTrack = typeof frames === 'function';
  const d = defOf(name);
  const req = requiredRadius(speed);

  /* flatten every arc to at least the required radius */
  let clamped = false;
  const segs = d.segs.map(sg => {
    const k0 = sg.k || 0;
    if (!k0) return { L: sg.L, k: 0, g: sg.g || 0, w: sg.w === undefined ? 1 : sg.w };
    const r = 1 / Math.abs(k0);
    if (r >= req) return { L: sg.L, k: k0, g: sg.g || 0, w: sg.w === undefined ? 1 : sg.w };
    clamped = true;
    return { L: sg.L, k: Math.sign(k0) / req, g: sg.g || 0, w: sg.w === undefined ? 1 : sg.w };
  });

  const prof = profile(segs, 12);
  const pts = path(prof, 1);
  const group = new THREE.Group();
  group.name = 'shape-' + name;

  /* ---- the ribbon: two edges per sample, banked where the shape asks for it ---- */
  const mat = new THREE.MeshStandardMaterial({ color, roughness: .92, metalness: .06, flatShading: true });
  const pos = [], idx = [], uv = [];
  const maxBank = 12 * Math.PI / 180;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const hw = (BASE_W / 2) * (p.w === undefined ? 1 : p.w);
    const fwd = new THREE.Vector3(Math.sin(p.th), 0, Math.cos(p.th));
    const right = new THREE.Vector3(fwd.z, 0, -fwd.x);
    const bank = d.bank ? Math.min(maxBank, Math.atan(d.designV * d.designV * Math.abs(p.k) / 9.81)) * Math.sign(p.k || 1) : 0;
    const dy = Math.sin(bank) * hw, dxr = Math.cos(bank) * hw;
    const c = new THREE.Vector3(p.x, p.y, p.z);
    const L = c.clone().addScaledVector(right, -dxr); L.y -= dy;
    const R = c.clone().addScaledVector(right, dxr); R.y += dy;
    pos.push(L.x, L.y, L.z, R.x, R.y, R.z);
    uv.push(0, p.s / 8, 1, p.s / 8);
    if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const ribbon = new THREE.Mesh(geo, mat);
  ribbon.frustumCulled = false;
  if (!onTrack) group.add(ribbon);

  /* ---- the shape's own features ---- */
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa3b2, roughness: .45, metalness: .6, flatShading: true });
  const glow = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: .2, roughness: .5, flatShading: true });
  const at = s => { const q = pts[Math.max(0, Math.min(pts.length - 1, Math.round(s)))]; return q; };
  /* world placement of local metre s: the shape's own path, or the game's track when `frames` is given */
  const world = (ls) => {
    if (!onTrack) { const q = at(ls); return { x: q.x, y: q.y, z: q.z, th: q.th, w: q.w, R: null }; }
    const f = frames(startS + ls); return { x: f.p.x, y: f.p.y, z: f.p.z, th: 0, w: 1, R: f.R, U: f.U, F: f.F, p: f.p };
  };
  const hwAt = (ls) => (BASE_W / 2) * (onTrack ? 1 : (at(ls).w === undefined ? 1 : at(ls).w));
  const edge = (ls, sd) => { const q = world(ls); const hw = sd * hwAt(ls); if (q.R) return new THREE.Vector3(q.p.x, q.p.y, q.p.z).addScaledVector(new THREE.Vector3(q.R.x, q.R.y, q.R.z), hw); return new THREE.Vector3(q.x + hw, q.y, q.z); };
  const yawOf = (ls) => { if (onTrack) { const q = world(ls); return Math.atan2(q.F.x, q.F.z); } const q = at(ls); return Math.atan2(Math.sin(q.th), Math.cos(q.th)); };
  const box = (w, h, dd, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), m); b.position.set(x, y, z); group.add(b); return b; };

  const addAt = (geo, mat2, ls, sd, dy, yawOff = 0) => {
    const e = edge(ls, sd);
    const m2 = new THREE.Mesh(geo, mat2);
    m2.position.set(e.x, e.y + dy, e.z);
    m2.rotation.y = yawOf(ls) + yawOff;
    group.add(m2); return m2;
  };
  const spanOf = (sg) => { let acc = 0, s0 = null, s1 = null; for (const x of d.segs) { if (x === sg) { s0 = acc; s1 = acc + x.L; } acc += x.L; } return [s0 === null ? 0 : s0, s1 === null ? 0 : s1]; };

  if (d.roof) {                                   /* tunnel: roof band, two walls, lamps */
    const [a0, b0] = d.roof;
    for (let ls = a0; ls <= b0; ls += 10) {
      const hw = hwAt(ls);
      addAt(new THREE.BoxGeometry(hw * 2 + .8, .5, 10.4), mat, ls, 0, 6.4);
      addAt(new THREE.BoxGeometry(.6, 6.4, 10.4), mat, ls, -1, 3.2);
      addAt(new THREE.BoxGeometry(.6, 6.4, 10.4), mat, ls, 1, 3.2);
      if (Math.round(ls) % 20 < 10) addAt(new THREE.BoxGeometry(1.4, .34, .34), glow, ls, 0, 6.0);
    }
  }
  if (d.walls) {                                  /* viaduct: parapets both sides, pillars below */
    const [a0, b0] = d.walls;
    for (let ls = a0; ls <= b0; ls += 4) {
      addAt(new THREE.BoxGeometry(.35, 1.1, 4.2), steel, ls, -1, .55);
      addAt(new THREE.BoxGeometry(.35, 1.1, 4.2), steel, ls, 1, .55);
      if (Math.round(ls) % 16 < 4) addAt(new THREE.BoxGeometry(1.5, 7.0, 1.5), mat, ls, 0, -3.6);
    }
  }
  if (name === 'pinch') {                         /* pinch: kerb walls closing both edges */
    const seg = d.segs.find(x => x.w !== undefined && x.w < 1);
    const [a0, b0] = seg ? spanOf(seg) : [40, 110];
    for (let ls = a0; ls <= b0; ls += 3) {
      addAt(new THREE.BoxGeometry(.4, .95, 3.2), steel, ls, -1, .47);
      addAt(new THREE.BoxGeometry(.4, .95, 3.2), glow, ls, 1, .47);
    }
  }
  if (d.bank || name === 'descent') {              /* sweeper / slalom / descent: their identity is the road's own shape, so
                                                      on the real track they get edge rails that follow the bank instead of a
                                                      second road surface */
    const total = prof.total;
    for (let ls = 20; ls <= total - 20; ls += 4) {
      addAt(new THREE.BoxGeometry(.3, .55, 4.2), steel, ls, -1, .3);
      addAt(new THREE.BoxGeometry(.3, .55, 4.2), steel, ls, 1, .3);
      if (Math.round(ls) % 24 < 4) { addAt(new THREE.BoxGeometry(.34, .22, .5), glow, ls, -1, .62); addAt(new THREE.BoxGeometry(.34, .22, .5), glow, ls, 1, .62); }
    }
  }
  if (d.island) {                                 /* split: a raised island cutting the road in two */
    const [a0, b0] = d.island;
    for (let ls = a0; ls <= b0; ls += 6) {
      addAt(new THREE.BoxGeometry(2.2, .45, 6.4), mat, ls, 0, .22);
      addAt(new THREE.BoxGeometry(2.4, .12, 6.4), glow, ls, 0, .46);
    }
  }

  return {
    name, group, length: prof.total, points: pts.length,
    requiredRadius: req, designV: d.designV, clamped,
    ok: !clamped,
    startS, speed,
    minRadius: Math.min(...segs.filter(s => s.k).map(s => 1 / Math.abs(s.k)), Infinity)
  };
}

/* place a built shape on the track frame: `frame` is { p, F, R, U } from the game's own sampler, `lateral` is the
   offset from the road centre (negative = left). The shape keeps its own centreline; the caller only chooses where
   its origin sits and which way it points. */
export function placeShape(shape, frame, lateral = 0) {
  const g = shape.group;
  const m = new THREE.Matrix4().makeBasis(frame.R, frame.U, frame.F);
  g.quaternion.setFromRotationMatrix(m);
  g.position.copy(frame.p).addScaledVector(frame.R, lateral);
  g.updateMatrixWorld(true);
  return g;
}
