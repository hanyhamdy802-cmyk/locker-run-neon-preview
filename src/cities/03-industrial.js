// 03 - Industrial zone ("Steel Works")
// Identity: grey-steel haze, rows of grain silos, tall chimneys with smoke,
// pipe racks, gantry cranes, storage tanks, orange warning stripes.
// Landmark: a cluster of huge silos plus three striped chimneys beside the road.
import { Batch, makeSky, rng } from './kit.js';

export const meta = { id: 'industrial', name: 'Industrial Zone', order: 3 };

export const environment = {
  /* NEON NIGHT (main 00:34): an industrial yard lit by sodium and cyan. Steel, concrete and gantries stay, but the sky is
     near-black with a teal horizon glow and the lamps do the work. Was daylight: sky bottom #d7cfc0, fog #b9b8b2. */
  sky: { top: '#03050a', mid: '#123040', bottom: '#1f7f8f', sunColor: '#9fe8ff', sunDir: [0.22, 0.9, -0.42], sunSharp: 60, sunSize: 0.9985, glow: 0.28 },
  fog: { color: '#0a1014', near: 60, far: 460 },
  lights: {
    sun: { color: '#ffa24a', intensity: 0.7, dir: [0.5, 0.28, -1] },
    hemi: { sky: '#1f6f7a', ground: '#0a0c10', intensity: 0.7 },
    ambient: { color: '#2a8fff', intensity: 0.18 }
  }
};

const PAL = {
  ground: '#5c5a56', slab: '#77746d', curb: '#8a867d',
  steel: ['#8d98a3', '#a4adb5', '#6f7b87', '#b8bfc5'],
  rust: '#9a5a3c', hut: ['#7d8791', '#9aa3ab', '#b0a79a', '#8a6e5a'],
  red: '#c8452f', white: '#eeeae0', yellow: '#e8b21f', dark: '#2c2e33',
  pipe: '#b86a3a', lit: '#ffcf86', smoke: '#8c8c8e'
};

export function build(THREE, opts = {}) {
  const roadHalf = opts.roadHalfWidth === undefined ? 7 : opts.roadHalfWidth;
  const L = opts.length === undefined ? 900 : opts.length;
  const R = rng(opts.seed === undefined ? 37 : opts.seed);
  const group = new THREE.Group();
  group.name = 'city-industrial';
  const B = new Batch(THREE, { seed: 6, vary: 0.07 });
  const G = new Batch(THREE, { seed: 8, vary: 0.02 });
  const S = new Batch(THREE, { seed: 2, vary: 0.04 });

  B.box(0, -1.0, -L * 0.55, 1400, 0.62, L * 1.9, PAL.ground);
  B.boxB(roadHalf + 3, -0.02, -L * 0.5, 6, 0.2, L, '#05070a');
  B.boxB(-roadHalf - 3, -0.02, -L * 0.5, 6, 0.2, L, '#05070a');
  // yellow kerb stripes
  for (let i = 0; i < 70; i++) {
    const z = -i * 13;
    B.boxB(roadHalf + 0.15, 0.1, z, 0.3, 0.14, 6, PAL.yellow);
    B.boxB(-roadHalf - 0.15, 0.1, z - 6, 0.3, 0.14, 6, PAL.yellow);
  }

  function silo(x, z, r, h) {
    const c = PAL.steel[(R() * 4) | 0];
    B.cylB(x, 0, z, r, r, h, 10, c);
    B.coneB(x, h, z, r * 1.02, r * 0.5, 10, '#6a747e');
    B.cylB(x, h + r * 0.5, z, 0.12, 0.12, 1.2, 4, PAL.dark);
    for (let k = 1; k < 4; k++) B.cylB(x, h * k / 4, z, r * 1.03, r * 1.03, 0.25, 10, '#5d6770');
  }
  function chimney(x, z, h, r) {
    const n = 6;
    for (let k = 0; k < n; k++) {
      const y = h * k / n;
      B.cylB(x, y, z, r * (1 - (k + 1) / n * 0.35), r * (1 - k / n * 0.35), h / n, 10, k % 2 ? PAL.white : PAL.red);
    }
    B.cylB(x, h, z, r * 0.8, r * 0.7, 0.8, 10, PAL.dark);
    // smoke puffs
    for (let k = 0; k < 4; k++) S.sphere(x + 1.5 + k * 2.2, h + 3 + k * 3.6, z, 2.4 + k * 1.4, 6, PAL.smoke, { sy: 0.8 });
  }
  function tank(x, z, r, h) {
    B.cylB(x, 0, z, r, r, h, 12, PAL.steel[1]);
    B.cylB(x, h, z, r * 0.2, r, 0.9, 12, '#5d6770');
    B.cylB(x, 0.4, z, r * 1.01, r * 1.01, 0.5, 12, PAL.red);
  }
  function shed(x, z, w, d, h, side) {
    const c = PAL.hut[(R() * 4) | 0];
    B.boxB(x, 0, z, w, h, d, c);
    B.prism(x, h, z, w + 0.4, 1.8, d + 0.4, '#5f6a73', { ry: Math.PI / 2 });
    const fx = x - side * (w / 2 + 0.06);
    for (let k = 0; k < 3; k++) G.box(fx, h * 0.62, z + (k - 1) * d * 0.28, 0.1, 1.0, 2.2, PAL.lit);
    B.box(fx, 1.8, z, 0.14, 3.4, 5.5, PAL.dark);
    B.boxB(fx - side * 0.1, 0.2, z, 0.12, 0.5, d, PAL.yellow);
  }
  function pipeRack(x, z, len, h) {
    for (let k = 0; k <= 4; k++) B.boxB(x, 0, z - len / 2 + k * len / 4, 0.7, h, 0.7, PAL.steel[2]);
    for (let p = 0; p < 3; p++) B.cyl(x, h + 0.2 + p * 0.0, z, 0.35, 0.35, len, 6, p === 1 ? PAL.pipe : PAL.steel[3], { rx: Math.PI / 2 });
    B.box(x, h, z, 1.3, 0.3, len, PAL.steel[2]);
  }
  function crane(x, z, h, side) {
    B.boxB(x, 0, z, 1.2, h, 1.2, PAL.yellow);
    B.boxB(x - side * 6, h, z, 14, 0.9, 1.0, PAL.yellow);
    B.boxB(x - side * 12.5, h - 2.6, z, 0.12, 2.6, 0.12, PAL.dark);
    B.boxB(x - side * 12.5, h - 3.4, z, 1.2, 0.8, 1.2, PAL.red);
    B.boxB(x + side * 3, h + 0.9, z, 3, 2, 1.2, PAL.steel[2]);
  }

  // frontage: sheds + tanks + racks, both sides
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 28; i++) {
      const z = -10 - i * 30 - R() * 8;
      if (z < -L) break;
      const w = 12 + R() * 12, d = 16 + R() * 10, h = 6 + R() * 6;
      shed(side * (roadHalf + 9 + w / 2), z, w, d, h, side);
      if (R() < 0.45) tank(side * (roadHalf + 38 + R() * 10), z + 6, 4 + R() * 3, 8 + R() * 6);
      if (R() < 0.35) pipeRack(side * (roadHalf + 5), z - 12, 22, 5.5);
      if (R() < 0.18) crane(side * (roadHalf + 8), z - 5, 20 + R() * 8, side);
    }
  }
  // distant skyline: chimneys, silos
  for (let i = 0; i < 14; i++) {
    const side = R() < 0.5 ? -1 : 1;
    chimney(side * (50 + R() * 80), -120 - R() * 650, 38 + R() * 24, 2 + R());
  }
  for (let i = 0; i < 12; i++) {
    const side = R() < 0.5 ? -1 : 1;
    silo(side * (45 + R() * 70), -100 - R() * 650, 5 + R() * 3, 22 + R() * 14);
  }

  // ---- LANDMARK: silo bank + 3 striped chimneys on the right ---------------
  const lx = roadHalf + 24, lz = -85;
  for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) {
    silo(lx + a * 11.5, lz - b * 11.5, 5, 30 + ((a + b) % 3) * 5);
  }
  // connecting gantry on top
  B.boxB(lx + 11.5, 36, lz - 17, 26, 0.7, 1.4, PAL.steel[2]);
  B.boxB(lx + 11.5, 36.7, lz - 17, 1.2, 4, 1.2, PAL.yellow);
  chimney(lx - 12, lz - 6, 62, 3.2);
  chimney(lx - 12, lz - 26, 54, 2.8);
  chimney(lx - 12, lz + 14, 48, 2.6);
  // blast furnace tower on the left side
  const fx = -(roadHalf + 20), fz = -150;
  B.boxB(fx, 0, fz, 14, 10, 14, PAL.hut[1]);
  B.cylB(fx, 10, fz, 4.5, 6, 22, 10, PAL.rust);
  B.cylB(fx, 32, fz, 3, 4.5, 8, 10, PAL.steel[2]);
  B.cylB(fx, 40, fz, 1.2, 1.4, 14, 8, PAL.dark);
  G.sphere(fx, 54.5, fz, 1.6, 6, '#ff8a2a');
  for (let k = 0; k < 4; k++) B.cyl(fx + 8 + k * 3, 12, fz, 0.5, 0.5, 26, 6, PAL.pipe, { rz: 0.5 });

  // lamps
  for (let i = 0; i < 26; i++) {
    const z = -12 - i * 32;
    if (z < -L) break;
    [-1, 1].forEach((s) => {
      B.cylB(s * (roadHalf + 1), 0.2, z + (s > 0 ? 0 : 16), 0.1, 0.14, 6, 5, PAL.dark);
      G.box(s * (roadHalf + 0.2), 6.1, z + (s > 0 ? 0 : 16), 1.1, 0.2, 0.5, PAL.lit);
    });
  }

  const solid = B.finish();
  const glow = G.finish();
  const smoke = S.finish({ transparent: true, opacity: 0.8 });
  const sky = makeSky(THREE, environment.sky);
  group.add(solid, glow, smoke, sky);
  return {
    group,
    update(dt, t, camera) { if (camera) sky.position.set(camera.position.x, 0, camera.position.z); smoke.position.y = Math.sin(t * 0.4) * 0.6; },
    dispose() { group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); },
    stats: { tris: Math.round(B.tris + G.tris + S.tris), drawCalls: 4 }
  };
}
