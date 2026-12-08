// Tall glass towers ("Glass District")
// Identity: a canyon of mirrored blue-teal towers, wide pale boulevard, deep blue
// daylight sky. Landmark: a stepped supertall with a lit crown and antenna,
// standing in an open plaza on the right so it reads against the sky.
import { Batch, makeSky, rng } from './kit.js';

export const meta = { id: 'glass', name: 'Tall Glass Towers', order: 5 };

export const environment = {
  /* NEON NIGHT (main 00:34): the glass towers keep their towers and their reflections; the sky behind them is night with a
     magenta-to-cyan glow, so the glass has something dark and coloured to mirror. Was daylight: sky bottom #dceffb, fog
     #c9e1f4. */
  sky: { top: '#04040f', mid: '#2a1a55', bottom: '#ff9a4c', sunColor: '#ffb08a', sunDir: [0.22, 0.9, -0.42], sunSharp: 240, sunSize: 0.9988, glow: 0.32 },
  fog: { color: '#0c0a16', near: 100, far: 620 },
  lights: {
    sun: { color: '#ffb08a', intensity: 1.25, dir: [-0.42, 0.66, -1] },
    hemi: { sky: '#7a5ab0', ground: '#1a1826', intensity: 1.35 },
    ambient: { color: '#ff8a4c', intensity: 0.3 }
  }
};

const PAL = {
  /* NEON NIGHT (main 00:47): the towers keep their towers, their grid and their reflections, but the glass is dark now and the
     light comes from the windows. Was daylight glass: #3f86b8 / #4d9bc9 / #2d6e9c / #4f9fae / #6fa8cf / #35688f with pale
     steel. Geometry, heights and placement untouched - only the surface colours. */
  ground: '#0d1014', plaza: '#141a22',
  glass: ['#0b1526', '#0e1b30', '#0a1220', '#101c2e', '#0c1830', '#091120'],
  frame: '#0e1626', lit: '#7ef2ff', steel: '#1a2230', accent: '#ff7a3d', pole: '#1b2430'
};

// canvas texture drawn in code: a window grid per tower tint
function gridTexture(THREE, floors, cols, tint) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = tint; x.fillRect(0, 0, 128, 256);
  const fh = 256 / floors, cw = 128 / cols;
  for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
    /* night windows: most panes are dark glass, a scattering are lit - cyan, and one in nine amber - so the towers read as
       lit buildings instead of pale daylight slabs. */
    const l = Math.random();
    if (l < 0.22) { x.fillStyle = l < 0.05 ? 'rgba(255,178,90,0.85)' : 'rgba(126,242,255,0.75)'; }
    else { x.fillStyle = `rgba(90,140,180,${(0.06 + Math.random() * 0.08).toFixed(2)})`; }
    x.fillRect(k * cw + 1, f * fh + 1, cw - 2, fh - 3);
  }
  x.fillStyle = 'rgba(6,10,18,0.85)';
  for (let f = 0; f <= floors; f++) x.fillRect(0, f * fh - 1, 128, 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function build(THREE, opts = {}) {
  const roadHalf = opts.roadHalfWidth === undefined ? 7 : opts.roadHalfWidth;
  const L = opts.length === undefined ? 900 : opts.length;
  const R = rng(opts.seed === undefined ? 51 : opts.seed);
  const group = new THREE.Group();
  group.name = 'city-glass';
  const B = new Batch(THREE, { seed: 4, vary: 0.05 });
  const G = new Batch(THREE, { seed: 5, vary: 0.02 });

  const mats = PAL.glass.map((t) => new THREE.MeshLambertMaterial({ map: gridTexture(THREE, 14, 5, t), flatShading: true }));
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const buckets = mats.map(() => []);
  function tower(x, z, w, d, h, tint) {
    const i = tint === undefined ? (R() * mats.length) | 0 : tint % mats.length;
    buckets[i].push({ x, y: h / 2, z, w, h, d });
    B.boxB(x, h, z, w * 0.9, h * 0.035 + 0.8, d * 0.9, PAL.frame);
  }

  // ground + boulevard edges
  B.box(0, -1.0, -L * 0.55, 1400, 0.62, L * 1.9, PAL.ground);
  B.boxB(roadHalf + 2.5, -0.02, -L * 0.5, 5, 0.2, L, '#05070a');
  B.boxB(-roadHalf - 2.5, -0.02, -L * 0.5, 5, 0.2, L, '#05070a');

  // plaza in front of the landmark: open on the right for z in [-250, -140]
  const plazaOpen = (z) => z < -140 && z > -250;

  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 30; i++) {
      const z = -10 - i * 24 - R() * 7;
      if (z < -L) break;
      const skip = side > 0 && plazaOpen(z);
      // row 0: lower, near the road, so the sky stays open down the middle
      if (!skip) {
        const w = 12 + R() * 7, d = 15 + R() * 8;
        const h = 24 + R() * 26;
        tower(side * (roadHalf + 27 + R() * 5 + w / 2), z, w, d, h); /* main 00:39: row 0 sat 11-14 m off the road and read as a violet wall against the racing line at night - set back to 27-32 m so the row reads as towers with a skyline behind them */
      }
      // row 1: taller, set back
      const w2 = 15 + R() * 10, d2 = 16 + R() * 9;
      const h2 = (skip ? 90 : 58) + R() * 55;
      tower(side * (roadHalf + 68 + R() * 10 + w2 / 2), z + 6, w2, d2, h2);
    }
  }

  // far skyline for depth
  for (let i = 0; i < 46; i++) {
    const side = R() < 0.5 ? -1 : 1;
    tower(side * (95 + R() * 170), -280 - R() * 560, 16 + R() * 16, 16 + R() * 16, 100 + R() * 120);
  }

  // ---- LANDMARK: stepped supertall in the plaza, right side ---------------
  const lx = roadHalf + 26, lz = -188;
  // podium
  B.boxB(lx, 0, lz, 34, 8, 34, PAL.steel);
  B.boxB(lx, 8, lz, 30, 2, 30, PAL.frame);
  const tiers = [[24, 8, 30], [19, 30, 52], [14, 52, 70], [9.5, 70, 84]];
  tiers.forEach(([w, y0, y1], k) => {
    buckets[(k + 1) % mats.length].push({ x: lx, y: (y0 + y1) / 2, z: lz, w, h: y1 - y0, d: w });
    B.boxB(lx, y1, lz, w + 1.6, 0.9, w + 1.6, PAL.frame);
    // corner mullions read as a silhouette detail
    const h = w / 2 - 0.3;
    [[h, h], [-h, h], [h, -h], [-h, -h]].forEach(([dx, dz]) =>
      B.boxB(lx + dx, y0, lz + dz, 0.7, y1 - y0, 0.7, PAL.steel));
  });
  // lit crown ring
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    G.box(lx + Math.cos(a) * 5.2, 85.2, lz + Math.sin(a) * 5.2, 2.6, 0.6, 2.6, PAL.accent);
  }
  G.cylB(lx, 84, lz, 3.6, 4.4, 2.4, 8, PAL.lit);
  B.cylB(lx, 86, lz, 0.35, 3.4, 4, 8, PAL.steel);
  B.cylB(lx, 90, lz, 0.16, 0.3, 12, 4, PAL.steel);
  G.sphere(lx, 102.4, lz, 0.9, 6, '#ff5a2a');

  // twin towers on the left, joined by a sky bridge
  const tx = -(roadHalf + 30), tz = -170;
  buckets[0].push({ x: tx, y: 48, z: tz, w: 17, h: 96, d: 17 });
  B.boxB(tx, 96, tz, 18, 1.4, 18, PAL.frame);
  buckets[2].push({ x: tx - 20, y: 39, z: tz - 8, w: 15, h: 78, d: 15 });
  B.boxB(tx - 20, 78, tz - 8, 16, 1.2, 16, PAL.frame);
  B.boxB(tx - 9.5, 62, tz - 4, 5, 4.5, 7, PAL.steel);
  G.box(tx - 9.5, 62, tz - 4, 5.2, 0.5, 7.2, PAL.lit);

  // street lamps
  for (let i = 0; i < 24; i++) {
    const z = -12 - i * 34;
    if (z < -L) break;
    [-1, 1].forEach((s) => {
      B.cylB(s * (roadHalf + 0.8), 0.2, z + (s > 0 ? 0 : 17), 0.1, 0.13, 6.5, 5, PAL.pole);
      G.box(s * (roadHalf - 0.2), 6.7, z + (s > 0 ? 0 : 17), 1.4, 0.18, 0.4, PAL.lit);
    });
  }

  // instanced tower meshes: one draw call per glass tint
  const meshes = [];
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  let tris = 0;
  buckets.forEach((arr, i) => {
    if (!arr.length) return;
    const im = new THREE.InstancedMesh(boxGeo, mats[i], arr.length);
    arr.forEach((b, k) => {
      v.set(b.x, b.y, b.z); s3.set(b.w, b.h, b.d);
      m4.compose(v, q, s3);
      im.setMatrixAt(k, m4);
    });
    im.instanceMatrix.needsUpdate = true;
    im.frustumCulled = false;
    meshes.push(im);
    tris += arr.length * 12;
  });

  const solid = B.finish();
  const glow = G.finish();
  const sky = makeSky(THREE, environment.sky);
  group.add(solid, glow, sky, ...meshes);
  return {
    group,
    update(dt, t, camera) { if (camera) sky.position.set(camera.position.x, 0, camera.position.z); },
    dispose() {
      group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
      boxGeo.dispose();
    },
    stats: { tris: Math.round(B.tris + G.tris + tris), drawCalls: 3 + meshes.length }
  };
}
