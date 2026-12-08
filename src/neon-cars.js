/* neon-cars.js - the traffic set. Seven silhouette families, ten eras each: seventy shapes.
   Every body is an extruded side profile (bonnet, windscreen rake, roof, rear window rake, boot step, bumper) plus wheels,
   tail lights, a rear window with a bright frame and an exhaust. One profile generator driven by an era parameter, so ten
   eras per family cost ten small geometries.

   Orientation: the car faces -Z (away from the camera). The player sees its rear: +Z face.

   Three rules this file exists to keep:
   1. Colour says everything, shape says nothing. Each shape is built once and cached; the red lethal twin is that same
      cached geometry with only the neon materials swapped, so the two are identical vertex for vertex.
   2. Nothing clips. Every car colour peaks under the composer's bloom gate of .78, except the tail bars which sit on it.
      Above the gate the tubes bloom and their halos fill the body with pale mint.
   3. No badge, crest, emblem, lettering or plate is modelled, and no maker name is carried in the shipped code: the family
      keys are neutral ids.

   Era 0 is the newest, era 9 the oldest. */

import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const FAMILIES = {
  /* long bonnet, upright nose, three-box saloon that goes low and wide with age */
  f1: { L: 4.9, W: 1.92, roofH: 1.46, bonnet: 0.30, boot: 0.72, rake: 0.62, era: { roofDrop: 0.10, widthDrop: 0.14, bootRise: 0.10, boxy: 0.55 } },
  /* wedgier, lower roof, sharper tail */
  f2: { L: 4.8, W: 1.88, roofH: 1.43, bonnet: 0.33, boot: 0.70, rake: 0.70, era: { roofDrop: 0.09, widthDrop: 0.12, bootRise: 0.08, boxy: 0.60 } },
  /* the long one: biggest footprint, flattest roof, most presence */
  f3: { L: 5.5, W: 2.02, roofH: 1.55, bonnet: 0.32, boot: 0.78, rake: 0.52, era: { roofDrop: 0.10, widthDrop: 0.16, bootRise: 0.12, boxy: 0.50 } },
  /* mid-engined supercar: very low, long tail, cabin far forward */
  f4: { L: 4.6, W: 1.98, roofH: 1.19, bonnet: 0.20, boot: 0.62, rake: 0.90, era: { roofDrop: 0.06, widthDrop: 0.10, bootRise: 0.06, boxy: 0.45 }, mid: 0.14 },
  /* wedge: flat planes, cab-forward, the lowest roof of all */
  f5: { L: 4.7, W: 2.00, roofH: 1.14, bonnet: 0.16, boot: 0.60, rake: 1.05, era: { roofDrop: 0.05, widthDrop: 0.08, bootRise: 0.05, boxy: 0.40 }, mid: 0.18 },
  /* two-door: long doors, roof drops into the boot */
  f6: { L: 4.7, W: 1.90, roofH: 1.34, bonnet: 0.30, boot: 0.68, rake: 0.95, era: { roofDrop: 0.08, widthDrop: 0.12, bootRise: 0.08, boxy: 0.55 } },
  /* open top: no roof behind the screen, so the silhouette is a low deck and a raked screen */
  f7: { L: 4.7, W: 1.90, roofH: 1.30, bonnet: 0.30, boot: 0.66, rake: 0.95, open: 1, era: { roofDrop: 0.08, widthDrop: 0.12, bootRise: 0.08, boxy: 0.55 } },
};

export const FAMILY_KEYS = Object.keys(FAMILIES);
export const ERAS = 10;

/* Outline colours, one per family. Yellow and gold are absent by rule (yellow is the special car's colour) and so is red
   (red belongs to the lethal twin). The brightest channel of every entry is at or under .72, under the .78 gate. */
export const CAR_NEON = [
  [0.02, 0.52, 0.70],   /* cyan - the calibrated tube colour */
  [0.18, 0.44, 0.72],   /* ice blue */
  [0.40, 0.16, 0.70],   /* violet */
  [0.62, 0.12, 0.52],   /* magenta */
  [0.02, 0.60, 0.44],   /* teal */
  [0.26, 0.24, 0.70],   /* indigo */
  [0.10, 0.58, 0.56],   /* sea green */
];
export const TWIN_RED = [0.70, 0.07, 0.045];   /* the lethal twin's outline and rim caps */
export const TAIL_RED = [0.78, 0.05, 0.03];    /* tail bars: on the gate, hot red, no clipping */
export const TUBE_R = 0.035;                   /* tube section, metres */

export function eraParams(fam, era) {
  const f = FAMILIES[fam] || FAMILIES.f1, e = Math.max(0, Math.min(ERAS - 1, era | 0)), k = e / (ERAS - 1);  /* k: 0 newest, 1 oldest */
  const g = f.era;
  return {
    fam, era: e,
    L: f.L * (1 + 0.02 * k),                       /* older cars are a touch longer in the nose */
    W: f.W * (1 - g.widthDrop * k),                /* and narrower */
    roofH: f.roofH * (1 - g.roofDrop * (1 - k)),   /* the roof climbs back up with age */
    bonnet: f.bonnet * (1 + 0.45 * k),             /* and the bonnet grows */
    boot: f.boot + g.bootRise * k,                 /* the boot steps up into a box */
    rake: f.rake * (1 - 0.55 * k),                 /* the rear window stands up */
    boxy: g.boxy * k,                              /* how square the shoulders are */
    mid: f.mid || 0,
    open: f.open || 0,
    light: k < 0.25 ? 'led' : k < 0.55 ? 'square' : 'round',   /* thin LED bar, then a square cluster, then round lamps */
  };
}

/* ---------------- shared materials: one set for all seventy, created once per THREE ---------------- */
const MATS = new WeakMap();
function haloTexture(THREE) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 1, 32, 32, 31);
  gr.addColorStop(0, 'rgba(255,72,40,.85)'); gr.addColorStop(.35, 'rgba(220,30,16,.26)'); gr.addColorStop(1, 'rgba(120,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
function poolTexture(THREE) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  gr.addColorStop(0, 'rgba(255,52,26,.55)'); gr.addColorStop(.35, 'rgba(190,18,8,.20)'); gr.addColorStop(.72, 'rgba(120,0,0,.06)'); gr.addColorStop(1, 'rgba(80,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
function mats(THREE) {
  let M = MATS.get(THREE); if (M) return M;
  const glow = (rgb, extra) => new THREE.MeshBasicMaterial(Object.assign({ color: new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]), toneMapped: false }, extra || {}));
  M = {
    /* body and glass are the two surfaces that went pale mint when they were more metallic or smoother under the level's
       hemi light, so both are held exactly where the calibrated build left them */
    body: new THREE.MeshStandardMaterial({ color: 0x090c12, roughness: 0.58, metalness: 0.25, emissive: 0x05060a }),
    glass: new THREE.MeshBasicMaterial({ color: 0x070a10 }),
    tyre: new THREE.MeshStandardMaterial({ color: 0x08080c, roughness: 0.95, metalness: 0 }),
    tail: glow(TAIL_RED),
    halo: new THREE.MeshBasicMaterial({ map: haloTexture(THREE), color: new THREE.Color().setRGB(TAIL_RED[0], TAIL_RED[1], TAIL_RED[2]), transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }), /* main 13:37: red must scale with danger. An ordinary car keeps real tail bars but its glow is cut to a quarter, so the hottest red in the frame belongs to the lethal twin */
    haloRed: new THREE.MeshBasicMaterial({ map: haloTexture(THREE), color: new THREE.Color().setRGB(TAIL_RED[0], TAIL_RED[1], TAIL_RED[2]), transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending, depthWrite: false }),
    pool: new THREE.MeshBasicMaterial({ map: poolTexture(THREE), color: new THREE.Color().setRGB(TAIL_RED[0], TAIL_RED[1], TAIL_RED[2]), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }), /* same rule on the road: the ordinary car's pool is a hint, the twin's is a pool of red */
    poolRed: new THREE.MeshBasicMaterial({ map: poolTexture(THREE), color: new THREE.Color().setRGB(TAIL_RED[0], TAIL_RED[1], TAIL_RED[2]), transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending, depthWrite: false }),
    neon: CAR_NEON.map(rgb => glow(rgb)),
    rim: glow([0.435, 0.722, 0.812], { transparent: true, opacity: 0.6 }),   /* 0x6fb8cf, the calibrated rim cap */
    neonRed: glow(TWIN_RED),
    poolGeo: new THREE.PlaneGeometry(1.0, 1.0).rotateX(-Math.PI / 2),
    haloGeo: new THREE.PlaneGeometry(1.0, 1.0),
  };
  MATS.set(THREE, M);
  return M;
}

/* ---------------- one shape, built once: geometry merged per material ---------------- */
const SHAPES = new WeakMap();  /* THREE -> Map(key -> shape) */
export function carShape(THREE, fam, era) {
  const e = Math.max(0, Math.min(ERAS - 1, era | 0)), key = fam + ':' + e;
  let byKey = SHAPES.get(THREE); if (!byKey) { byKey = new Map(); SHAPES.set(THREE, byKey); }
  let s = byKey.get(key); if (s) return s;
  s = buildShape(THREE, fam, e); byKey.set(key, s); return s;
}

/* Every edge of the silhouette becomes a real tube of TUBE_R, not a one-pixel line: the accepted car look on staging is a
   3.5 cm section, and a line reads thinner than that as soon as the camera is close. */
function tubeGeo(THREE, edgeGeo, r) {
  const pos = edgeGeo.attributes.position, geos = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), S = new THREE.Vector3(1, 1, 1), m4 = new THREE.Matrix4();
  for (let i = 0; i + 1 < pos.count; i += 2) {
    A.fromBufferAttribute(pos, i); B.fromBufferAttribute(pos, i + 1);
    D.subVectors(B, A); const len = D.length(); if (len < 1e-4) continue;
    Q.setFromUnitVectors(Z, D.normalize());
    M.addVectors(A, B).multiplyScalar(0.5);
    const g = new THREE.BoxGeometry(r, r, len + r * 0.5);
    m4.compose(M, Q, S); g.applyMatrix4(m4); geos.push(g);
  }
  edgeGeo.dispose();
  return geos.length ? mergeGeometries(geos, false) : null;
}

function buildShape(THREE, fam, era) {
  const p = eraParams(fam, era);
  const L = p.L, W = p.W, roofH = p.roofH, boot = p.boot, rake = p.rake, bonnet = p.bonnet, boxy = p.boxy;

  /* ---- side profile, rear at +Z, front at -Z, extruded across the width ---- */
  const zr = L * 0.5, zf = -L * 0.5;
  const bootFront = zr - L * 0.30;                  /* base of the rear window */
  const roofRear = zr - L * (0.30 + 0.10 * rake);
  const roofFront = zf + L * (0.24 + 0.10 * (1 - rake));
  const bonnetBase = zf + L * (0.20 + bonnet * 0.55);
  const P = [
    [zr, 0.16],                                   /* rear bottom */
    [zr + 0.02 * boxy, 0.52],                     /* bumper face */
    [zr - 0.02, boot],                            /* boot lid rear edge */
    [bootFront, boot + 0.02],                     /* boot lid front */
    [roofRear, roofH],                            /* rear window top */
    [roofFront, roofH + 0.01],                    /* roof front */
    [bonnetBase, roofH * 0.62],                   /* windscreen base */
    [zf + L * 0.12, roofH * 0.56 + 0.02],         /* bonnet */
    [zf + 0.02, roofH * 0.46],                    /* nose top */
    [zf, 0.30],                                   /* nose face */
    [zf, 0.16],                                   /* front bottom */
  ];
  const shape = new THREE.Shape();
  shape.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length; i++) shape.lineTo(P[i][0], P[i][1]);
  shape.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false, curveSegments: 1 });
  bodyGeo.translate(0, 0, -W / 2);
  bodyGeo.rotateY(Math.PI / 2);                    /* the profile is in XZ now: length along Z, width along X */
  bodyGeo.computeVertexNormals();

  /* ---- rear window: a dark panel with a bright frame, set into the rear screen ---- */
  const winW = W * 0.74, winH = Math.max(0.16, (roofH - boot) * 0.62);
  const winGeo = new THREE.PlaneGeometry(winW, winH);
  const win = new THREE.Mesh(winGeo);
  win.position.set(0, boot + (roofH - boot) * 0.45, bootFront + (roofRear - bootFront) * 0.45 + 0.02);
  win.rotation.x = -0.5 * rake;                    /* follows the rear screen rake */
  win.updateMatrix();
  const winGlass = winGeo.clone().applyMatrix4(win.matrix);
  const winFrame = new THREE.EdgesGeometry(winGeo).scale(1.02, 1.02, 1.02).applyMatrix4(win.matrix);

  /* rear bumper line */
  const bumperGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(W * 0.98, 0.10, 0.02));
  bumperGeo.translate(0, 0.34, zr + 0.015);

  /* the whole silhouette as tubes: body edges, the rear screen frame and the bumper line, in one geometry */
  const edgeGeo = mergeGeometries([new THREE.EdgesGeometry(bodyGeo, 25), winFrame, bumperGeo], false);
  const lines = tubeGeo(THREE, edgeGeo, TUBE_R);

  /* ---- tail bars: the calibrated panel, scaled to the car's width ---- */
  const ly = boot * 0.88;
  const k = W / 1.9;
  const lw = p.light === 'led' ? 0.52 * k : p.light === 'square' ? 0.30 * k : 0.20 * k;
  const lh = p.light === 'led' ? 0.20 : p.light === 'square' ? 0.16 : 0.17;
  const tailGeos = [], haloGeos = [];
  for (const sx of [-1, 1]) {
    const geo = p.light === 'round'
      ? new THREE.CylinderGeometry(lh * 0.5, lh * 0.5, 0.07, 12).rotateX(Math.PI / 2)
      : new THREE.BoxGeometry(lw, lh, 0.07);
    const x = sx * (p.light === 'led' ? 0.60 * k : (W * 0.5 - lw * 0.5 - 0.06));
    geo.translate(x, ly, zr + 0.02);
    tailGeos.push(geo);
    const hg = new THREE.PlaneGeometry(lw * 2.0, lh * 2.6);
    hg.translate(x, ly, zr + 0.05);
    haloGeos.push(hg);
  }

  /* ---- exhaust / diffuser: two dark mouths, sharing the tyre material so they cost no extra draw call ---- */
  const exGeos = [];
  for (const sx of [-1, 1]) { const ex = new THREE.CylinderGeometry(0.055, 0.055, 0.10, 8).rotateX(Math.PI / 2); ex.translate(sx * 0.34, 0.20, zr + 0.01); exGeos.push(ex); }

  /* ---- wheels: tyres that meet the road, rims picked out in the family colour ---- */
  const R = 0.34, wb = L * 0.30;
  const tyreGeos = [], rimGeos = [];
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) {
    const tyre = new THREE.CylinderGeometry(R, R, 0.22, 14).rotateZ(Math.PI / 2);
    tyre.translate(sx * (W * 0.5 - 0.05), R, sz * wb);
    tyreGeos.push(tyre);
    const rim = new THREE.TorusGeometry(R * 0.55, 0.022, 6, 14).rotateY(Math.PI / 2);
    rim.translate(sx * (W * 0.5 - 0.03), R, sz * wb);
    rimGeos.push(rim);
  }

  const merge = (arr) => arr.length === 1 ? arr[0] : mergeGeometries(arr, false);
  return {
    fam, era: p.era, params: p,
    geo: { body: bodyGeo, glass: winGlass, lines, tail: merge(tailGeos), halo: merge(haloGeos), dark: merge([...tyreGeos, ...exGeos]), rim: merge(rimGeos) },
    len: L, width: W, height: roofH,
  };
}

/* ---------------- one car instance: a clone that shares the cached geometry ---------------- */
const TEMPLATES = new WeakMap();  /* THREE -> Map(fam:era -> template Group) */
function template(THREE, fam, era) {
  let byKey = TEMPLATES.get(THREE); if (!byKey) { byKey = new Map(); TEMPLATES.set(THREE, byKey); }
  const key = fam + ':' + era, hit = byKey.get(key); if (hit) return hit;
  const M = mats(THREE), s = carShape(THREE, fam, era);
  const ci = Math.max(0, FAMILY_KEYS.indexOf(fam));
  const g = new THREE.Group();
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };
  add(s.geo.body, M.body);
  add(s.geo.glass, M.glass);
  add(s.geo.dark, M.tyre);
  add(s.geo.tail, M.tail);
  add(s.geo.halo, M.halo);
  add(s.geo.rim, M.rim);
  add(s.geo.lines, M.neon[ci]);
  const pool = new THREE.Mesh(M.poolGeo, M.pool);
  pool.scale.set(s.width * 1.9, 1, 3.4); pool.position.set(0, 0.04, s.len * 0.5 + 1.5);
  g.add(pool);
  g.userData = { parts: { lines: 6, rim: 5, halo: 4, pool: 7 } };   /* child indices, JSON-safe because clone() copies userData */
  byKey.set(key, g);
  return g;
}

/* A car ready to spawn: { m, h, d, w, lethal }. h is the roof, d the full body length and w the half width, so the hit box
   is the body and nothing more. `red` swaps only the neon materials: identical geometry, different hue. */
export function newCar(THREE, fam, era, red) {
  const M = mats(THREE), s = carShape(THREE, fam, era), tpl = template(THREE, fam, era);
  const g = tpl.clone();
  const ci = Math.max(0, FAMILY_KEYS.indexOf(fam));
  const parts = tpl.userData.parts;
  g.children[parts.lines].material = red ? M.neonRed : M.neon[ci];
  g.children[parts.rim].material = M.rim;   /* the rim cap is the same on every car: the outline alone carries the colour */
  if (red) { g.children[parts.halo].material = M.haloRed; g.children[parts.pool].material = M.poolRed; }   /* main 13:37: the lethal twin is the brightest red object in the scene at every distance - full silhouette, full glow, full pool - while the ordinary car keeps only its tail bars */
  g.userData = { fam, era: s.era, red: !!red, lethal: !!red, len: s.len, width: s.width, height: s.height };
  return { m: g, h: s.height, d: s.len, w: s.width * 0.5, lethal: !!red };
}

/* The debug hook main.js exposes as window.__carBuild: one car of a given shape, as a plain group. */
export function buildNeonCar(THREE, opts = {}) {
  const fam = FAMILY_KEYS.includes(opts.fam) ? opts.fam : FAMILY_KEYS[0];
  return newCar(THREE, fam, opts.era || 0, !!opts.red).m;
}

/* ---------------- the deck: every run deals all seventy shapes in a random order ----------------
   His rule is that distribution is random across all levels and differs each run, and that nothing about family, generation,
   level or distance may pick a shape. A shuffled deck of all seventy does both: the order is a pure shuffle of the set, so no
   level, chunk or distance can bias it, and one full deck guarantees every shape appears inside seventy car spawns - which is
   what makes "all seventy reachable in a normal run" true by construction instead of by luck. */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function makeCarDeck(seed) {
  const rnd = mulberry32((seed ^ 0x51ed270b) >>> 0);
  let deck = [], i = 0;
  const refill = () => {
    deck = []; for (const f of FAMILY_KEYS) for (let e = 0; e < ERAS; e++) deck.push([f, e]);
    for (let k = deck.length - 1; k > 0; k--) { const j = (rnd() * (k + 1)) | 0; const t = deck[k]; deck[k] = deck[j]; deck[j] = t; }
    i = 0;
  };
  refill();
  return { next() { if (i >= deck.length) refill(); const d = deck[i++]; return { fam: d[0], era: d[1] }; }, size: () => FAMILY_KEYS.length * ERAS };
}
