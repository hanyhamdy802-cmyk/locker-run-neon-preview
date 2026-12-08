// 01 - Coastal city at sunset ("Sunset Coast")
// Identity: LOW + WIDE, warm, and WATER. A long low seafront of cream and
// terracotta blocks against a huge orange sky, a palm-lined promenade with a
// sea wall, a beach with parasols, a white-and-red lighthouse on the headland,
// and the sun sitting on the sea.
import { Batch, GlowLines, makeSky, rng } from './kit.js';

export const meta = { id: 'coastal', name: 'Coastal City at Sunset', order: 1 };

export const environment = {
  sky: { top: '#02030a', mid: '#3d1f6e', bottom: '#2aa8c8', sunColor: '#9fe8ff', sunDir: [0.34, 0.05, -1], sunSharp: 220, sunSize: 0.9988, glow: 0.9, bands: 1 },
  fog: { color: '#08111f', near: 60, far: 420 },
  lights: {
    sun: { color: '#7fe3ff', intensity: 1.5, dir: [0.45, 0.26, -1] },
    hemi: { sky: '#39d7ff', ground: '#2a1050', intensity: 1.1 },
    ambient: { color: '#6a3cff', intensity: 0.22 }
  }
};

const PAL = {
  sand: '#0a1220', sandDark: '#080e1a', rock: '#121a2a',
  wall: '#0d1424', curb: '#123047',
  bld: ['#0e1626', '#101c30', '#0c1420', '#131f33', '#0b1120', '#122238', '#0f1a2c', '#0a1220'],
  roof: '#0b1220',
  win: '#0a2030', lit: '#7ef2ff',
  palm: '#0a1020', trunk: '#0e1420', pole: '#0b1020', lamp: '#7ef2ff',
  boat: '#0e1a2c', sail: '#d8f6ff'
};

export function build(THREE, opts = {}) {
  const roadHalf = opts.roadHalfWidth === undefined ? 7 : opts.roadHalfWidth;
  const L = opts.length === undefined ? 900 : opts.length;
  const R = rng(opts.seed === undefined ? 11 : opts.seed);

  const group = new THREE.Group();
  group.name = 'city-coastal';
  const B = new Batch(THREE, { seed: 5, vary: 0.08 });
  const G = new Batch(THREE, { seed: 9, vary: 0.02 }); // unlit glow bits
  const GL = new GlowLines(THREE);   // architectural detail drawn as glowing lines with a graduated halo

  // ---- shoreline layout ---------------------------------------------------
  const shoreX = roadHalf + 5.6;   // where the beach starts (sea wall)
  const waterX = shoreX + 9;       // where the water starts
  const waterY = -0.72;

  // land slab: city side only, so the sea is never hidden under the ground
  B.box(-400 + shoreX, -1.0, -L * 0.55, 800, 0.62, L * 1.9, PAL.sandDark);
  // promenade
  B.boxB(roadHalf + 1.7, -0.02, -L * 0.5, 3.6, 0.24, L, '#05070a'); /* owner 01:44 «وخلي الرصيف اسود معتم»: the pavement is black and unlit; the kerb lighting stays */
  // city-side kerb
  B.boxB(-roadHalf - 0.6, -0.02, -L * 0.5, 1.2, 0.18, L, '#05070a');
  // sea wall
  B.boxB(shoreX - 0.4, -0.02, -L * 0.5, 0.9, 1.15, L, PAL.wall);
  // beach: a wedge from the wall down to the water
  B.box(shoreX + 4.4, -0.42, -L * 0.5, 9.6, 0.5, L, PAL.sand, { rz: -0.062 });

  // ---- sea ----------------------------------------------------------------
  const seaMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color('#152a4e') },
      uShallow: { value: new THREE.Color('#3d6f9c') },
      uGlint: { value: new THREE.Color('#ffc27c') },
      uHaze: { value: new THREE.Color('#e8a97e') },
      uSunX: { value: 0.34 }
    },
    vertexShader: `
      varying vec3 vW;
      void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vW = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `
      uniform float uTime, uSunX; uniform vec3 uDeep, uShallow, uGlint, uHaze;
      varying vec3 vW;
      void main(){
        float a = sin(vW.z * 0.42 + uTime * 1.0) * 0.5 + 0.5;
        float b = sin(vW.x * 0.9 - uTime * 1.6 + sin(vW.z * 0.15) * 2.2) * 0.5 + 0.5;
        float c = sin(vW.z * 0.11 - uTime * 0.5) * 0.5 + 0.5;
        float g = smoothstep(0.60, 0.99, a * b * 1.55) * (0.35 + 0.65 * c);
        // sun path: a widening bright column on the water
        float lane = exp(-pow((vW.x - 150.0) / (55.0 + vW.z * -0.0), 2.0));
        vec3 col = mix(uDeep, uShallow, 0.18 + 0.34 * a);
        col = mix(col, uGlint, g * (0.30 + 0.62 * lane));
        // shallow turquoise near the beach
        float shallow = smoothstep(26.0, 3.0, vW.x - 0.0);
        col = mix(col, uShallow * 1.25, shallow * 0.55);
        float d = length(vW - cameraPosition);
        col = mix(col, uHaze, smoothstep(120.0, 760.0, d));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1600, 2600, 1, 1), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(waterX + 800, waterY, -L * 0.5);
  group.add(sea);

  // foam line where the water meets the sand
  B.box(waterX + 0.6, waterY + 0.02, -L * 0.5, 1.6, 0.06, L, '#f4e6d2');
  B.box(waterX + 2.4, waterY + 0.01, -L * 0.5, 0.8, 0.05, L, '#e6d3bd');

  // ---- the city: low, wide blocks on the land side -------------------------
  const rows = 3;
  for (let i = 0; i < 52; i++) {
    const z = -12 - i * 15.5 - R() * 7;
    if (z < -L) break;
    for (let r = 0; r < rows; r++) {
      const depth = 12 + R() * 16;
      const w = 13 + R() * 20;
      const h = (r === 0 ? 6 + R() * 8 : 7 + R() * 11) + (R() < 0.10 ? 11 : 0);
      const nearX = -(roadHalf + 5.5 + r * 30 + R() * 8);
      const x = nearX - w / 2;
      const c = PAL.bld[(R() * PAL.bld.length) | 0];
      B.boxB(x, 0, z, w, h, depth, c);

      // parapet + roof clutter
      B.boxB(x, h, z, w + 0.5, 0.7, depth + 0.5, PAL.roof);
      if (R() < 0.8) {
        const tx = x + (R() - 0.5) * w * 0.5, tz = z + (R() - 0.5) * depth * 0.5;
        B.cylB(tx, h + 0.7, tz, 0.9, 1.1, 1.8, 7, '#8a8074');
        B.cylB(tx, h + 2.5, tz, 0.05, 1.1, 0.7, 7, '#6d6459');
      }
      if (R() < 0.6) B.boxB(x + (R() - 0.5) * w * 0.6, h + 0.7, z + (R() - 0.5) * depth * 0.6, 2.2, 2.6, 2.2, c);

      // road-facing facade: window bands, awnings, balconies
      const fx = x + w / 2 + 0.06;
      const floors = Math.max(1, Math.floor((h - 1) / 3.1));
      for (let f = 0; f < floors; f++) {
        const y = 1.7 + f * 3.1;
        const lit = R() < 0.34;
        (lit ? G : B).box(fx, y, z, 0.12, 1.3, depth * 0.84, lit ? PAL.lit : PAL.win);
      }
      if (r === 0 && R() < 0.75) {
        const ac = R() < 0.5 ? '#e8d9c4' : '#c95f4a';
        B.boxB(fx + 1.1, 2.9, z, 2.4, 0.18, depth * 0.7, ac, { rz: 0.22 });
      }
      if (r === 0 && R() < 0.5) B.boxB(fx + 0.5, 3.1, z, 1.1, 0.16, depth * 0.55, PAL.wall);
    }
  }

  // ---- palms along the promenade ------------------------------------------
  function palm(x, z, h) {
    const lean = (R() - 0.35) * 1.4;
    let px = x, py = 0;
    const segs = 5;
    for (let s = 0; s < segs; s++) {
      const hh = h / segs;
      const t = (s + 0.5) / segs;
      const bend = lean * t * t;
      B.cyl(px + bend * 0.5, py + hh / 2, z, 0.16 - s * 0.012, 0.23 - s * 0.012, hh * 1.03, 6, PAL.trunk, { rz: -bend * 0.14 });
      px += bend * 0.62; py += hh * 0.97;
    }
    // crown: fronds swept outward and drooping
    for (let f = 0; f < 9; f++) {
      const a = (f / 9) * Math.PI * 2 + R() * 0.3;
      const len = 2.6 + R() * 1.3;
      const droop = 0.42 + R() * 0.35;
      const mx = px + Math.sin(a) * len * 0.5, mz = z + Math.cos(a) * len * 0.5;
      B.box(mx, py - 0.10 - droop * 0.5, mz, 0.42, 0.09, len, PAL.palm, { ry: a, rx: droop });
      B.box(px + Math.sin(a) * len * 0.92, py - 0.16 - droop * 1.05, z + Math.cos(a) * len * 0.92,
        0.30, 0.07, len * 0.5, PAL.palm, { ry: a, rx: droop * 1.9 });
    }
    B.sphere(px, py - 0.02, z, 0.40, 6, '#3a2b32');
  }
  for (let i = 0; i < 46; i++) {
    const z = -8 - i * 17 - R() * 4;
    if (z < -L) break;
    palm(roadHalf + 3.2 + R() * 0.6, z, 7.5 + R() * 4.5);
  }
  for (let i = 0; i < 14; i++) palm(-(roadHalf + 26 + R() * 18), -30 - R() * 320, 8 + R() * 5);

  // ---- parasols + loungers on the beach ------------------------------------
  for (let i = 0; i < 22; i++) {
    const z = -20 - i * 34 - R() * 10;
    if (z < -L) break;
    const x = shoreX + 2.6 + R() * 3.4;
    const c = ['#e2574c', '#f2d06b', '#f6f0e2', '#4f9d8a'][(R() * 4) | 0];
    B.cylB(x, -0.55, z, 0.05, 0.05, 2.0, 5, '#cfc2ac');
    B.coneB(x, 1.15, z, 1.35, 0.55, 8, c);
    B.boxB(x + 1.6, -0.62, z + 0.6, 0.9, 0.14, 1.9, '#f6efe2', { ry: R() });
  }

  // ---- street lamps --------------------------------------------------------
  for (let i = 0; i < 34; i++) {
    const z = -14 - i * 26;
    if (z < -L) break;
    B.cylB(roadHalf + 1.0, 0.2, z, 0.09, 0.12, 5.2, 5, PAL.pole);
    B.boxB(roadHalf + 0.4, 5.3, z, 1.4, 0.14, 0.14, PAL.pole);
    G.sphere(roadHalf - 0.25, 5.2, z, 0.26, 6, PAL.lamp);
    B.cylB(-roadHalf - 1.0, 0.2, z + 13, 0.09, 0.12, 5.2, 5, PAL.pole);
    G.sphere(-roadHalf - 1.0, 5.35, z + 13, 0.24, 6, PAL.lamp);
  }

  // ---- landmark: white lighthouse on the headland, right in frame ----------
  const lx = shoreX + 7, lz = -150;
  for (let i = 0; i < 10; i++) {
    B.sphere(lx + (R() - 0.5) * 22, -1.4 + R() * 0.8, lz + (R() - 0.5) * 24, 3 + R() * 5, 5, PAL.rock, { sy: 0.4 });
  }
  B.cylB(lx, -0.4, lz, 3.6, 4.4, 1.9, 8, '#cfc6b6');
  let y0 = 1.5;
  for (let i = 0; i < 5; i++) {
    const r0 = 3.0 - i * 0.24;
    B.cylB(lx, y0, lz, r0 - 0.24, r0, 5.4, 10, i % 2 === 0 ? '#f8f2e6' : '#c4553f');
    y0 += 5.4;
  }
  B.cylB(lx, y0, lz, 3.5, 3.5, 0.35, 12, '#3b3a44');
  B.cylB(lx, y0 + 0.35, lz, 2.5, 2.5, 0.9, 12, '#f8f2e6');
  G.cylB(lx, y0 + 1.25, lz, 1.9, 1.9, 2.4, 10, '#ffe3ad');
  B.cylB(lx, y0 + 1.2, lz, 2.15, 2.15, 0.25, 10, '#3b3a44');
  B.cylB(lx, y0 + 3.6, lz, 0.2, 2.4, 2.2, 10, '#b8493a');
  B.sphere(lx, y0 + 6.0, lz, 0.4, 6, '#e8c46a');
  // keeper's house at the foot
  B.boxB(lx - 8, -0.3, lz + 3, 7, 4.2, 6, '#f4ecdd');
  B.prism(lx - 8, 3.9, lz + 3, 7.4, 2.0, 6.4, '#b8493a');

  // ---- little harbour: pier + masts ----------------------------------------
  const pz = -78;
  B.boxB(shoreX - 1.0, -0.55, pz, 14, 0.45, 4.2, '#b8a894');
  for (let i = 0; i < 7; i++) B.cylB(shoreX - 7 + i * 2.2, -1.6, pz - 1.9, 0.32, 0.32, 1.4, 5, '#8a7a6c');
  for (let i = 0; i < 5; i++) {
    const bx = shoreX + 6 + R() * 22, bz = pz - 6 - R() * 40;
    const s = 2.4 + R() * 1.6;
    B.box(bx, waterY + 0.35, bz, s, 0.7, s * 0.45, PAL.boat);
    B.box(bx, waterY + 3.2, bz, 0.12, 5.6, 0.12, '#8a7a6c'); // mast
    B.box(bx, waterY + 2.6, bz + 0.5, 0.06, 2.6, 1.1, PAL.sail); // sail
  }

  // ---- boats and sails out on the water ------------------------------------
  for (let i = 0; i < 9; i++) {
    const bx = waterX + 30 + R() * 260, bz = -40 - R() * 520;
    const s = 3 + R() * 3.5;
    B.box(bx, waterY + 0.5, bz, s, 0.9, s * 0.4, PAL.boat);
    if (R() < 0.7) {
      B.box(bx, waterY + 4.4, bz, 0.14, 7.6, 0.14, '#9a8a76');
      B.box(bx, waterY + 4.2, bz + 0.9, 0.07, 5.0, 1.9, PAL.sail);
      B.box(bx, waterY + 3.4, bz - 0.8, 0.07, 3.4, 1.4, PAL.sail);
    }
  }

  // ---- distant headlands to close the horizon ------------------------------
  B.sphere(240, -7, -600, 130, 7, '#6a4a52', { sy: 0.20 });
  B.sphere(-180, -9, -680, 160, 7, '#6a4a52', { sy: 0.18 });

  const solid = B.finish();
  const glow = G.finish();
  const sky = makeSky(THREE, environment.sky);
  group.add(solid, glow, sky);

  return {
    group,
    update(dt, t, camera) {
      seaMat.uniforms.uTime.value = t;
      if (camera) sky.position.set(camera.position.x, 0, camera.position.z);
    },
    dispose() {
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    },
    stats: { tris: Math.round(B.tris + G.tris), drawCalls: 4 }
  };
}
