// 04 - Wooden bridges and mountain roads ("Timber Pass")
// Identity: green pine mountains close on both sides, timber trestle bridges,
// log cabins and a sawmill, soft high-altitude daylight with mist in the valleys.
// Landmark: a tall wooden trestle viaduct crossing the valley right beside the road.
import { Batch, makeSky, rng } from './kit.js';

export const meta = { id: 'mountain', name: 'Wooden Bridges and Mountain Roads', order: 4 };

export const environment = {
  /* NEON NIGHT (main 00:34): the pines stay and the trestle bridges stay, but they are dark silhouettes now against a night
     sky with a cold cyan band behind the ridge, lit only enough to read the shape. Was daylight: sky bottom #eef2e4, fog
     #cfdcd6, sun 2.3. */
  sky: { top: '#02030a', mid: '#101a33', bottom: '#1b3f56', sunColor: '#8fd8ff', sunDir: [0.2, 0.92, -0.4], sunSharp: 260, sunSize: 0.9986, glow: 0.2 },
  fog: { color: '#080d14', near: 60, far: 480 },
  lights: {
    sun: { color: '#6fb8d8', intensity: 0.35, dir: [-0.35, 0.72, -1] },
    hemi: { sky: '#1d3a52', ground: '#0a1410', intensity: 0.45 },
    ambient: { color: '#3a2a7a', intensity: 0.16 }
  }
};

const PAL = {
  rock: ['#6d7360', '#7d8068', '#5d6552', '#8a8b74'],
  pine: ['#2f5a3c', '#356a45', '#274a33', '#3d7350'],
  trunk: '#4a3a2c', grass: '#5d7a45', dirt: '#7a6a4e',
  wood: ['#8a5f3c', '#a0714a', '#6f4a2e', '#b98a5c'],
  roof: '#5a3f2c', cabin: '#9a6b42', stone: '#8e8d84', mist: '#dfe9e6', pole: '#4a3a2c'
};

export function build(THREE, opts = {}) {
  const roadHalf = opts.roadHalfWidth === undefined ? 7 : opts.roadHalfWidth;
  const L = opts.length === undefined ? 900 : opts.length;
  const R = rng(opts.seed === undefined ? 73 : opts.seed);
  const group = new THREE.Group();
  group.name = 'city-mountain';
  const B = new Batch(THREE, { seed: 6, vary: 0.08 });
  const G = new Batch(THREE, { seed: 7, vary: 0.02 });
  const M = new Batch(THREE, { seed: 9, vary: 0.03 });

  B.box(0, -1.0, -L * 0.55, 1400, 0.62, L * 1.9, PAL.dirt);
  // grassy shoulders
  B.boxB(roadHalf + 4, -0.02, -L * 0.5, 8, 0.2, L, PAL.grass);
  B.boxB(-roadHalf - 4, -0.02, -L * 0.5, 8, 0.2, L, PAL.grass);

  function pine(x, z, h, r) {
    const c = PAL.pine[(R() * 4) | 0];
    B.cylB(x, 0, z, r * 0.16, r * 0.24, h * 0.3, 5, PAL.trunk);
    const tiers = 3;
    for (let k = 0; k < tiers; k++) {
      const t = k / tiers;
      B.coneB(x, h * 0.22 + t * h * 0.55, z, r * (1 - t * 0.55), h * 0.42, 6, c);
    }
  }
  function ridge(x, z, w, h, d) {
    // a mountain mass: a few big low-poly wedges
    const c = PAL.rock[(R() * 4) | 0];
    B.sphere(x, -h * 0.35, z, w * 0.5, 6, c, { sy: h / (w * 0.5) * 0.9, sz: d / w });
    for (let k = 0; k < 3; k++) {
      const t = (k + 1) / 4;
      B.sphere(x + (R() - 0.5) * w * 0.3, -h * 0.3 + h * t * 0.5, z + (R() - 0.5) * d * 0.3,
        w * (0.34 - k * 0.08), 5, PAL.rock[(R() * 4) | 0], { sy: 1.1, sz: d / w });
    }
  }
  // forested slopes on both sides, tall and close so it feels like a pass
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 40; i++) {
      const z = -6 - i * 24 - R() * 8;
      if (z < -L) break;
      // near pines
      for (let k = 0; k < 4; k++) {
        pine(side * (roadHalf + 6 + R() * 14), z + (R() - 0.5) * 16, 8 + R() * 10, 2 + R() * 1.6);
      }
      // a slope mass further out
      if (i % 2 === 0) ridge(side * (roadHalf + 46 + R() * 30), z, 70 + R() * 40, 34 + R() * 26, 80);
      // a few pines high on the slope
      for (let k = 0; k < 3; k++) pine(side * (roadHalf + 24 + R() * 26), z + (R() - 0.5) * 20, 10 + R() * 8, 2.2 + R() * 1.2);
    }
  }
  // far mountain wall closing the valley
  for (let i = 0; i < 9; i++) ridge(-420 + i * 110 + R() * 40, -700 - R() * 120, 220 + R() * 120, 120 + R() * 70, 200);

  // log cabins + sawmill along the road
  function cabin(x, z, w, d, h, side) {
    const c = PAL.wood[(R() * 4) | 0];
    B.boxB(x, 0, z, w, h, d, c);
    // log courses read as horizontal banding
    for (let k = 1; k < 5; k++) B.boxB(x, h * k / 5 - 0.12, z, w + 0.12, 0.18, d + 0.12, PAL.trunk);
    B.prism(x, h, z, w + 1.2, h * 0.5, d + 1.2, PAL.roof, { ry: Math.PI / 2 });
    const fx = x - side * (w / 2 + 0.06);
    G.box(fx, h * 0.6, z + d * 0.2, 0.1, 1.1, 1.4, '#ffd39a');
    B.box(fx, h * 0.32, z - d * 0.2, 0.14, h * 0.64, 1.6, PAL.roof);
    // porch posts
    B.cylB(fx - side * 1.2, 0, z + d * 0.42, 0.12, 0.12, h * 0.55, 5, PAL.trunk);
    B.cylB(fx - side * 1.2, 0, z - d * 0.42, 0.12, 0.12, h * 0.55, 5, PAL.trunk);
  }
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 16; i++) {
      const z = -20 - i * 52 - R() * 14;
      if (z < -L) break;
      const w = 8 + R() * 6, d = 9 + R() * 6, h = 4 + R() * 2.5;
      cabin(side * (roadHalf + 12 + w / 2 + R() * 4), z, w, d, h, side);
      // log piles
      for (let k = 0; k < 3; k++) B.cyl(side * (roadHalf + 9 + R() * 6), 0.6 + k * 0.9, z + 6 + R() * 6, 0.5, 0.5, 5, 6, PAL.trunk, { rz: Math.PI / 2, ry: R() * 0.4 });
    }
  }

  // ---- wooden trestle bridge: a timber viaduct crossing the road ahead -----
  // deck high above the road, running left-right (X), on a row of timber bents
  const bz = -120;
  const deckY = 16;
  const halfSpan = 62;
  for (let k = 0; k < 13; k++) {
    const x = -halfSpan + k * (halfSpan * 2 / 12);
    B.boxB(x, deckY, bz, 2.4, 0.7, 7.4, PAL.wood[1]);           // bent cap
    B.boxB(x, deckY + 0.7, bz, 0.35, 0.5, 7.4, PAL.wood[3]);    // rail
    // trestle legs: two splayed legs per bent, plus cross bracing
    const legH = deckY;
    B.box(x - 1.5, legH * 0.5, bz - 2.6, 0.8, legH, 0.8, PAL.wood[0], { rz: 0.06 });
    B.box(x + 1.5, legH * 0.5, bz - 2.6, 0.8, legH, 0.8, PAL.wood[0], { rz: -0.06 });
    B.box(x - 1.5, legH * 0.5, bz + 2.6, 0.8, legH, 0.8, PAL.wood[0], { rz: 0.06 });
    B.box(x + 1.5, legH * 0.5, bz + 2.6, 0.8, legH, 0.8, PAL.wood[0], { rz: -0.06 });
    for (let s = 0; s < 3; s++) {
      const yy = 2 + s * (deckY - 4) / 3;
      B.box(x, yy, bz - 2.6, 3.6, 0.3, 0.3, PAL.wood[2], { rz: (s % 2 ? 1 : -1) * 0.42 });
      B.box(x, yy, bz + 2.6, 3.6, 0.3, 0.3, PAL.wood[2], { rz: (s % 2 ? -1 : 1) * 0.42 });
    }
  }
  // longitudinal stringers under the deck
  for (let j = -1; j <= 1; j++) B.boxB(0, deckY - 0.55, bz + j * 2.6, halfSpan * 2, 0.55, 0.6, PAL.wood[2]);
  // a small hut on the far end of the bridge
  B.boxB(halfSpan + 4, deckY, bz, 7, 4, 6, PAL.cabin);
  B.prism(halfSpan + 4, deckY + 4, bz, 8, 2, 7, PAL.roof, { ry: Math.PI / 2 });

  // a second, lower footbridge crossing further back, left of frame
  const bz2 = -300, deckY2 = 10;
  for (let k = 0; k < 9; k++) {
    const x = -46 + k * 11.5;
    B.boxB(x, deckY2, bz2, 1.8, 0.5, 4.4, PAL.wood[1]);
    B.box(x - 1.1, deckY2 / 2, bz2 - 1.6, 0.6, deckY2, 0.6, PAL.wood[0]);
    B.box(x + 1.1, deckY2 / 2, bz2 - 1.6, 0.6, deckY2, 0.6, PAL.wood[0]);
    B.box(x, deckY2 * 0.5, bz2 - 1.6, 2.6, 0.25, 0.25, PAL.wood[2], { rz: 0.5 });
  }

  // mist in the valley
  for (let i = 0; i < 10; i++) M.sphere((R() - 0.5) * 260, 12 + R() * 10, -120 - R() * 420, 40 + R() * 40, 6, PAL.mist, { sy: 0.22 });

  // roadside marker posts
  for (let i = 0; i < 40; i++) {
    const z = -10 - i * 22;
    if (z < -L) break;
    B.boxB(roadHalf + 0.6, 0.2, z, 0.22, 1.1, 0.22, '#e8e2d2');
    B.boxB(-roadHalf - 0.6, 0.2, z + 11, 0.22, 1.1, 0.22, '#e8e2d2');
  }

  const solid = B.finish();
  const glow = G.finish();
  const mist = M.finish({ transparent: true, opacity: 0.34, depthWrite: false });
  const sky = makeSky(THREE, environment.sky);
  group.add(solid, glow, mist, sky);
  return {
    group,
    update(dt, t, camera) {
      if (camera) sky.position.set(camera.position.x, 0, camera.position.z);
      mist.position.x = Math.sin(t * 0.12) * 6;
    },
    dispose() { group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); },
    stats: { tris: Math.round(B.tris + G.tris + M.tris), drawCalls: 4 }
  };
}
