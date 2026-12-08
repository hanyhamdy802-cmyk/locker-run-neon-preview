// 02 - City of minarets and domes ("Old Quarter")
// Identity: sandstone + white, many domes, tall slender minarets, arched
// arcades, pale turquoise clear sky. Landmark: a great mosque with a big
// central dome and four minarets, right beside the road.
import { Batch, makeSky, rng } from './kit.js';

export const meta = { id: 'oldquarter', name: 'City of Minarets and Domes', order: 2 };

export const environment = {
  /* NEON NIGHT (main 00:34): the old quarter at night keeps its character - sandstone blocks, narrow lanes - but the light is
     now sodium amber from the lamps against a deep indigo sky, with the violet neon of the game as the ambient. Was daylight:
     cream sky #f6e8c8, fog #e9dcc0. */
  sky: { top: '#04040c', mid: '#241236', bottom: '#b26a28', sunColor: '#ffcf8a', sunDir: [0.22, 0.9, -0.42], sunSharp: 200, sunSize: 0.9985, glow: 0.3 },
  fog: { color: '#120b12', near: 80, far: 520 },
  lights: {
    sun: { color: '#ffb066', intensity: 0.55, dir: [-0.45, 0.62, -1] },
    hemi: { sky: '#3a2a55', ground: '#120a10', intensity: 0.5 },
    ambient: { color: '#6a3cff', intensity: 0.2 }
  }
};

const PAL = {
  ground: '#cdb48a', plaza: '#e6d5b0', curb: '#b99f76',
  stone: ['#e9d6ad', '#dcc193', '#f0e2c2', '#d3b689', '#e6cf9f', '#f4ead2'],
  dome: ['#2f8f8a', '#e9dfc6', '#c9a24a', '#3a7fa6'],
  gold: '#e0b342', white: '#f6f0e2', teal: '#2c8c88', navy: '#2a4d78',
  win: '#4a3a30', arch: '#5a463a', lit: '#ffd9a0', pole: '#3a342e'
};

export function build(THREE, opts = {}) {
  const roadHalf = opts.roadHalfWidth === undefined ? 7 : opts.roadHalfWidth;
  const L = opts.length === undefined ? 900 : opts.length;
  const R = rng(opts.seed === undefined ? 23 : opts.seed);
  const group = new THREE.Group();
  group.name = 'city-oldquarter';
  const B = new Batch(THREE, { seed: 3, vary: 0.06 });
  const G = new Batch(THREE, { seed: 4, vary: 0.02 });

  // ground + plazas + kerbs
  B.box(0, -1.0, -L * 0.55, 1400, 0.62, L * 1.9, PAL.ground);
  B.boxB(roadHalf + 2.2, -0.02, -L * 0.5, 4.4, 0.22, L, '#05070a');
  B.boxB(-roadHalf - 2.2, -0.02, -L * 0.5, 4.4, 0.22, L, '#05070a');

  // minaret: slender shaft, balconies, lantern, cone cap, finial
  function minaret(x, z, h, c) {
    const r = 1.15;
    B.boxB(x, 0, z, r * 2.9, 3.2, r * 2.9, c);
    B.cylB(x, 3.2, z, r, r * 1.12, h * 0.55, 10, c);
    const y1 = 3.2 + h * 0.55;
    B.cylB(x, y1, z, r * 1.9, r * 1.6, 0.55, 10, PAL.white);
    B.cylB(x, y1 + 0.55, z, r * 1.5, r * 1.5, 0.35, 10, PAL.teal);
    B.cylB(x, y1 + 0.5, z, r * 0.82, r * 0.9, h * 0.22, 10, c);
    const y2 = y1 + 0.5 + h * 0.22;
    B.cylB(x, y2, z, r * 1.5, r * 1.2, 0.45, 10, PAL.white);
    B.cylB(x, y2 + 0.45, z, r * 0.62, r * 0.7, h * 0.12, 10, c);
    const y3 = y2 + 0.45 + h * 0.12;
    B.coneB(x, y3, z, r * 0.95, h * 0.2, 10, PAL.teal);
    B.sphere(x, y3 + h * 0.2 + 0.2, z, 0.3, 6, PAL.gold);
    B.cylB(x, y3 + h * 0.2, z, 0.05, 0.05, 1.8, 4, PAL.gold);
    B.box(x, y3 + h * 0.2 + 1.7, z, 0.7, 0.7, 0.08, PAL.gold, { rz: 0.8 });
    G.box(x + r * 0.84, y1 + 1.4, z, 0.08, 1.1, 0.5, PAL.lit);
  }

  // dome on a drum
  function dome(x, y, z, r, c, seg) {
    B.cylB(x, y, z, r * 1.02, r * 1.05, r * 0.38, seg || 12, PAL.white);
    B.sphere(x, y + r * 0.38, z, r, seg || 12, c, { sy: 0.92 });
    B.cylB(x, y + r * 0.38 + r * 0.9, z, 0.05, 0.05, r * 0.55, 4, PAL.gold);
    B.sphere(x, y + r * 0.38 + r * 0.9 + r * 0.55, z, Math.max(0.2, r * 0.07), 5, PAL.gold);
  }

  // ordinary quarter building with flat roof, arcade and often a small dome
  function house(x, z, w, d, h, side) {
    const c = PAL.stone[(R() * PAL.stone.length) | 0];
    B.boxB(x, 0, z, w, h, d, c);
    B.boxB(x, h, z, w + 0.4, 0.5, d + 0.4, PAL.curb);
    const fx = x - side * (w / 2 + 0.06); // road-facing x
    const floors = Math.max(1, Math.floor((h - 1) / 3.2));
    for (let f = 0; f < floors; f++) {
      const y = 1.6 + f * 3.2;
      for (let k = 0; k < 2; k++) {
        const zz = z + (k - 0.5) * d * 0.4;
        const lit = R() < 0.25;
        (lit ? G : B).box(fx, y + 0.6, zz, 0.12, 1.6, 1.3, lit ? PAL.lit : PAL.win);
      }
    }
    // ground floor arcade
    for (let k = 0; k < 3; k++) B.box(fx - side * 0.1, 1.5, z + (k - 1) * d * 0.3, 0.14, 2.6, 1.8, PAL.arch);
    if (R() < 0.45) dome(x + (R() - 0.5) * w * 0.3, h + 0.5, z + (R() - 0.5) * d * 0.3, 2.2 + R() * 2.2, PAL.dome[(R() * 4) | 0]);
    else if (R() < 0.5) B.boxB(x, h + 0.5, z, w * 0.5, 2.2, d * 0.5, c);
  }

  // street frontage on both sides
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 60; i++) {
      const z = -10 - i * 21 - R() * 5;
      if (z < -L) break;
      for (let r = 0; r < 2; r++) {
        const w = 10 + R() * 14, d = 11 + R() * 9;
        const h = (r === 0 ? 5 + R() * 6 : 8 + R() * 10);
        const off = roadHalf + 5 + r * 26 + R() * 5;
        house(side * (off + w / 2), z, w, d, h, side);
      }
    }
  }

  // far minaret skyline: slender silhouettes poking out of the haze
  for (let i = 0; i < 12; i++) {
    const side = R() < 0.5 ? -1 : 1;
    minaret(side * (40 + R() * 90), -80 - R() * 700, 26 + R() * 18, PAL.stone[(R() * 6) | 0]);
  }
  for (let i = 0; i < 10; i++) {
    const side = R() < 0.5 ? -1 : 1;
    dome(side * (36 + R() * 100), 10 + R() * 8, -60 - R() * 650, 5 + R() * 5, PAL.dome[(R() * 4) | 0]);
  }

  // ---- LANDMARK: the great mosque, right of the road -----------------------
  const mx = roadHalf + 26, mz = -95;
  B.boxB(mx, 0, mz, 30, 12, 30, '#f2e6c8');            // prayer hall
  B.boxB(mx, 12, mz, 31, 0.8, 31, PAL.curb);
  B.boxB(mx - 15.4, 0.4, mz, 0.3, 8, 18, PAL.arch);     // big portal facing road
  B.boxB(mx - 15.2, 0.2, mz, 0.5, 10.5, 6, '#3a2c24');
  for (let k = -3; k <= 3; k++) if (k) B.boxB(mx - 15.3, 2.4, mz + k * 3.6, 0.3, 4, 1.8, PAL.arch);
  // ring of small semi-domes around the main one
  for (let a = 0; a < 4; a++) {
    const ang = a * Math.PI / 2 + Math.PI / 4;
    dome(mx + Math.cos(ang) * 11, 12.8, mz + Math.sin(ang) * 11, 4.2, PAL.dome[1], 12);
  }
  // main dome
  B.cylB(mx, 12.8, mz, 11, 11, 3.2, 16, PAL.white);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    G.box(mx + Math.cos(a) * 11.05, 14.2, mz + Math.sin(a) * 11.05, 0.5, 1.6, 0.5, PAL.lit, { ry: -a });
  }
  B.sphere(mx, 16, mz, 11.5, 16, PAL.dome[0], { sy: 0.95 });
  B.cylB(mx, 26.5, mz, 0.12, 0.2, 5.5, 5, PAL.gold);
  B.sphere(mx, 32.3, mz, 0.7, 6, PAL.gold);
  B.box(mx, 33.8, mz, 1.6, 1.6, 0.14, PAL.gold, { rz: 0.8 });
  // four minarets
  [[-17, -17], [17, -17], [-17, 17], [17, 17]].forEach(([dx, dz]) => minaret(mx + dx, mz + dz, 46, '#f4ead2'));

  // second, smaller mosque on the left for the opposite side of the frame
  const lx = -(roadHalf + 22), lz = -210;
  B.boxB(lx, 0, lz, 20, 9, 20, '#eadbb6');
  dome(lx, 9, lz, 7.5, PAL.dome[3], 14);
  minaret(lx + 12, lz + 12, 36, '#f4ead2');
  minaret(lx - 12, lz + 12, 36, '#f4ead2');

  // street lamps, lantern style
  for (let i = 0; i < 36; i++) {
    const z = -12 - i * 40;
    if (z < -L) break;
    [-1, 1].forEach((s) => {
      B.cylB(s * (roadHalf + 0.7), 0.2, z + (s > 0 ? 0 : 12), 0.1, 0.13, 4.6, 5, PAL.pole);
      G.box(s * (roadHalf + 0.7), 5.0, z + (s > 0 ? 0 : 12), 0.45, 0.7, 0.45, PAL.lit);
      B.coneB(s * (roadHalf + 0.7), 5.35, z + (s > 0 ? 0 : 12), 0.38, 0.45, 4, PAL.pole);
    });
  }

  const solid = B.finish();
  const glow = G.finish();
  const sky = makeSky(THREE, environment.sky);
  group.add(solid, glow, sky);
  return {
    group,
    update(dt, t, camera) { if (camera) sky.position.set(camera.position.x, 0, camera.position.z); },
    dispose() { group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); },
    stats: { tris: Math.round(B.tris + G.tris), drawCalls: 3 }
  };
}
