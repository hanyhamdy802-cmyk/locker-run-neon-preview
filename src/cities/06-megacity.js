// 06 - Final megacity ("Apex Megacity")
// Identity: night-fall purple/magenta sky, a wall of enormous towers with lit
// windows, neon bands, elevated highways and a colossal central spire with a
// halo ring. Biggest, densest, most imposing of the six.
import { Batch, makeSky, rng } from './kit.js';

export const meta = { id: 'megacity', name: 'Final Megacity', order: 6 };

export const environment = {
  sky: { top: '#0d0a2e', mid: '#5a2a72', bottom: '#ff8a6a', sunColor: '#ffb27a', sunDir: [0.0, 0.06, -1], sunSharp: 70, sunSize: 0.9992, glow: 0.7, bands: 0 },
  fog: { color: '#6a3a78', near: 90, far: 760 },
  lights: {
    sun: { color: '#ffa07a', intensity: 1.6, dir: [0.2, 0.3, -1] },
    hemi: { sky: '#8a5ab0', ground: '#1a1428', intensity: 1.0 },
    ambient: { color: '#b090d0', intensity: 0.22 }
  }
};

const PAL = {
  ground: '#1c1a2a', plaza: '#34304a',
  dark: ['#2a2740', '#332f52', '#262238', '#3a3560'],
  neon: ['#ff3d9a', '#3de0ff', '#ffb23d', '#9a6bff'],
  lit: '#ffe2a8', steel: '#8f8aa8', pole: '#2a2740'
};

function winTexture(THREE, tint) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 1024;   /* main 9:23: the 128x256 atlas was blurry up close; rows and columns scale with it */
  const x = c.getContext('2d');
  x.fillStyle = tint; x.fillRect(0, 0, 512, 1024);
  const cols = 32, rows = 128, cw = 512 / cols, rh = 1024 / rows;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    /* main 00:50: 55% of the cells lit in three random hues read as television static on a tower at 20 m. Now one window in six
       is lit, warm amber with a few cyan, so the wall of towers reads as buildings with the lights on. */
    if (Math.random() < 0.17) {
      const w = Math.random();
      x.fillStyle = w < 0.82 ? 'rgba(255,214,150,0.92)' : 'rgba(120,220,255,0.85)';
      x.fillRect(k * cw + 1, r * rh + 1, cw - 2, rh - 2);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;   /* crisp window edges instead of a smear when the camera is close */
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

export function build(THREE, opts = {}) {
  const roadHalf = opts.roadHalfWidth === undefined ? 7 : opts.roadHalfWidth;
  const L = opts.length === undefined ? 900 : opts.length;
  const R = rng(opts.seed === undefined ? 97 : opts.seed);
  const group = new THREE.Group();
  group.name = 'city-megacity';
  const B = new Batch(THREE, { seed: 2, vary: 0.05 });
  const G = new Batch(THREE, { seed: 3, vary: 0.0 });

  // towers: instanced boxes with lit-window textures, one draw call per tint
  const tints = ['#2a2740', '#332f52', '#262238', '#3a3560'];
  const mats = tints.map((t) => new THREE.MeshBasicMaterial({ map: winTexture(THREE, t), fog: true }));
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const buckets = mats.map(() => []);
  function tower(x, z, w, d, h, neon) {
    const i = (R() * mats.length) | 0;
    buckets[i].push({ x, y: h / 2, z, w, h, d });
    B.boxB(x, h, z, w * 0.85, 1.2, d * 0.85, PAL.steel);
    if (neon) {
      const c = PAL.neon[(R() * 4) | 0];
      G.boxB(x, h * 0.7, z, w + 0.4, 1.0, d + 0.4, c);
      G.boxB(x, h * 0.35, z, w + 0.4, 0.8, d + 0.4, c);
    }
    if (R() < 0.5) B.cylB(x, h + 1.2, z, 0.12, 0.3, 10 + R() * 14, 4, PAL.steel);
  }

  B.box(0, -1.0, -L * 0.55, 1600, 0.62, L * 1.9, PAL.ground);
  B.boxB(roadHalf + 2.5, -0.02, -L * 0.5, 5, 0.2, L, '#05070a');
  B.boxB(-roadHalf - 2.5, -0.02, -L * 0.5, 5, 0.2, L, '#05070a');
  // neon kerb strips
  G.boxB(roadHalf + 0.12, 0.1, -L * 0.5, 0.24, 0.1, L, PAL.neon[1]);
  G.boxB(-roadHalf - 0.12, 0.1, -L * 0.5, 0.24, 0.1, L, PAL.neon[0]);

  // dense wall of giants, three rows deep each side
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 26; i++) {
      const z = -8 - i * 28 - R() * 8;
      if (z < -L) break;
      for (let r = 0; r < 3; r++) {
        const w = 14 + R() * 12, d = 16 + R() * 10;
        const h = 60 + r * 40 + R() * 90;
        const off = roadHalf + 9 + r * 30 + R() * 5;
        tower(side * (off + w / 2), z + r * 6, w, d, h, R() < 0.45);
      }
    }
  }
  // far skyline, taller still
  for (let i = 0; i < 50; i++) {
    const side = R() < 0.5 ? -1 : 1;
    tower(side * (100 + R() * 220), -260 - R() * 560, 18 + R() * 22, 18 + R() * 22, 170 + R() * 160, R() < 0.5);
  }

  // elevated highways crossing the avenue
  for (let k = 0; k < 4; k++) {
    const z = -70 - k * 130, y = 26 + k * 3;
    B.boxB(0, y, z, 260, 1.4, 11, '#403b5c');
    G.boxB(0, y + 1.4, z + 5.6, 260, 0.35, 0.3, PAL.neon[3]);
    G.boxB(0, y + 1.4, z - 5.6, 260, 0.35, 0.3, PAL.neon[2]);
    for (const x of [-60, -22, 22, 60]) B.boxB(x, 0, z, 3, y, 4, '#2c2842');
  }

  // ---- LANDMARK: colossal central spire with halo ring ---------------------
  const sx = 0, sz = -520;
  B.boxB(sx, 0, sz, 70, 40, 70, '#2e2a48');
  const tiers = [[52, 40, 150], [40, 150, 250], [28, 250, 330], [16, 330, 390]];
  tiers.forEach(([w, y0, y1], k) => {
    buckets[k % mats.length].push({ x: sx, y: (y0 + y1) / 2, z: sz, w, h: y1 - y0, d: w });
    B.boxB(sx, y1, sz, w + 2, 1.4, w + 2, PAL.steel);
  });
  B.cylB(sx, 391, sz, 0.4, 5, 50, 6, PAL.steel);
  B.cylB(sx, 440, sz, 0.15, 0.4, 60, 4, PAL.steel);
  G.sphere(sx, 500, sz, 3, 6, '#ff3d9a');
  // halo ring
  for (let k = 0; k < 20; k++) {
    const a = (k / 20) * Math.PI * 2;
    G.box(sx + Math.cos(a) * 34, 300 + Math.sin(a) * 34, sz + 36, 6, 2.2, 2.2, PAL.neon[1], { rz: a });
  }
  // wider beacon ring on the near face
  G.boxB(sx, 395, sz, 18, 1.4, 18, PAL.neon[0]);

  // mid-distance second giant on the right, a rival silhouette
  const rx = roadHalf + 60, rz = -250;
  buckets[1].push({ x: rx, y: 130, z: rz, w: 30, h: 260, d: 30 });
  buckets[3].push({ x: rx, y: 290, z: rz, w: 18, h: 60, d: 18 });
  B.cylB(rx, 320, rz, 0.2, 1, 40, 5, PAL.steel);
  G.boxB(rx, 200, rz, 31, 1.4, 31, PAL.neon[3]);

  // street lamps
  for (let i = 0; i < 24; i++) {
    const z = -12 - i * 34;
    if (z < -L) break;
    [-1, 1].forEach((s) => {
      B.cylB(s * (roadHalf + 0.8), 0.2, z + (s > 0 ? 0 : 17), 0.1, 0.13, 6.5, 5, PAL.pole);
      G.box(s * (roadHalf - 0.2), 6.7, z + (s > 0 ? 0 : 17), 1.4, 0.18, 0.4, PAL.neon[2]);
    });
  }

  const meshes = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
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
  const glow = G.finish({ fog: false });
  glow.material = new THREE.MeshBasicMaterial({ vertexColors: true });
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
