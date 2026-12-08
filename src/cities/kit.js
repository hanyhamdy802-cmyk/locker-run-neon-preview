// kit.js - shared geometry kit for the LOCKER RUN city modules.
// Pure helpers: no imports, no external assets. Everything is generated in code.
// The kit is THREE-agnostic: you pass the THREE namespace in.

export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Collects transformed, vertex-coloured geometry and merges it into ONE mesh.
// One draw call per batch, which is what keeps this cheap on a phone.
let CORRIDOR = null;
const BUILDING_MIN_H = 3; /* below this a part is kerb, road, ground or a low prop: it never moves */
/* Road-corridor skip: main passes a predicate in city-local XZ, and any batch part taller than
   BUILDING_MIN_H whose footprint centre lands inside the corridor is dropped before it reaches the
   merged mesh. One hook here covers every building in every module; nothing else changes. */
export function setCorridor(fn) { CORRIDOR = fn; }
export class Batch {
  constructor(THREE, opts = {}) {
    this.T = THREE;
    this.vary = opts.vary === undefined ? 0.07 : opts.vary;
    this.pos = [];
    this.col = [];
    this.tris = 0;
    this.parts = 0;
    this.rand = rng(opts.seed === undefined ? 12345 : opts.seed);
    this._cache = new Map();
    this._c = new THREE.Color();
    this._v = new THREE.Vector3();
    this._q = new THREE.Quaternion();
    this._e = new THREE.Euler();
    this._s = new THREE.Vector3();
  }

  _geo(key, make) {
    let g = this._cache.get(key);
    if (!g) { g = make(); this._cache.set(key, g); }
    return g;
  }

  m4(x, y, z, rx, ry, rz, sx, sy, sz) {
    const T = this.T;
    this._v.set(x, y, z);
    this._e.set(rx || 0, ry || 0, rz || 0);
    this._q.setFromEuler(this._e);
    this._s.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz);
    return new T.Matrix4().compose(this._v, this._q, this._s);
  }

  add(geom, color, matrix) {
    if (CORRIDOR && matrix) {
      const e = matrix.elements;
      const sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]);
      if (sy > BUILDING_MIN_H) {
        this._v.setFromMatrixPosition(matrix);
        const push = CORRIDOR(this._v.x, this._v.z, Math.max(sx, sz) * 0.5);
        if (push) { matrix = matrix.clone(); matrix.elements[12] += push[0]; matrix.elements[14] += push[1]; }
      }
    }
    let g = geom.index ? geom.toNonIndexed() : geom.clone();
    if (matrix) g.applyMatrix4(matrix);
    const p = g.attributes.position.array;
    this._c.set(color);
    let f = 1;
    if (this.vary > 0) f = 1 + (this.rand() - 0.5) * 2 * this.vary;
    const r = this._c.r * f, gg = this._c.g * f, b = this._c.b * f;
    for (let i = 0; i < p.length; i += 3) {
      this.pos.push(p[i], p[i + 1], p[i + 2]);
      this.col.push(r, gg, b);
    }
    this.tris += p.length / 9;
    this.parts++;
    g.dispose();
    return this;
  }

  // ---- primitive helpers -------------------------------------------------
  // y is the CENTRE for box/cyl/sphere; use *B variants to pass the BASE.

  box(x, y, z, w, h, d, color, rot) {
    rot = rot || {};
    const g = this._geo('box', () => new this.T.BoxGeometry(1, 1, 1).toNonIndexed());
    return this.add(g, color, this.m4(x, y, z, rot.rx, rot.ry, rot.rz, w, h, d));
  }
  boxB(x, yBase, z, w, h, d, color, rot) { return this.box(x, yBase + h / 2, z, w, h, d, color, rot); }

  cyl(x, y, z, rt, rb, h, seg, color, rot) {
    rot = rot || {};
    const k = 'c' + seg + ':' + rt.toFixed(3) + ':' + rb.toFixed(3);
    const g = this._geo(k, () => new this.T.CylinderGeometry(rt, rb, 1, seg, 1, false).toNonIndexed());
    return this.add(g, color, this.m4(x, y, z, rot.rx, rot.ry, rot.rz, 1, h, 1));
  }
  cylB(x, yBase, z, rt, rb, h, seg, color, rot) { return this.cyl(x, yBase + h / 2, z, rt, rb, h, seg, color, rot); }

  cone(x, y, z, r, h, seg, color, rot) { return this.cyl(x, y, z, 0.0001, r, h, seg, color, rot); }
  coneB(x, yBase, z, r, h, seg, color, rot) { return this.cone(x, yBase + h / 2, z, r, h, seg, color, rot); }

  sphere(x, y, z, r, seg, color, scale) {
    scale = scale || {};
    const s = seg || 8;
    const g = this._geo('s' + s, () => new this.T.SphereGeometry(1, s, Math.max(4, Math.round(s * 0.6))).toNonIndexed());
    return this.add(g, color, this.m4(x, y, z, scale.rx, scale.ry, scale.rz,
      r * (scale.sx === undefined ? 1 : scale.sx),
      r * (scale.sy === undefined ? 1 : scale.sy),
      r * (scale.sz === undefined ? 1 : scale.sz)));
  }

  // triangular prism: 1 x 1 x 1, ridge along Z at the top
  prism(x, y, z, w, h, d, color, rot) {
    rot = rot || {};
    const g = this._geo('prism', () => {
      const T = this.T;
      const p = [];
      const A = [-0.5, 0, -0.5], B = [0.5, 0, -0.5], C = [0.5, 0, 0.5], D = [-0.5, 0, 0.5];
      const E = [0, 1, -0.5], F = [0, 1, 0.5];
      const tri = (a, b, c) => { p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); };
      tri(A, B, E);          // back gable
      tri(C, D, F);          // front gable
      tri(A, E, F); tri(A, F, D); // left slope
      tri(B, C, F); tri(B, F, E); // right slope
      const gg = new T.BufferGeometry();
      gg.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      return gg;
    });
    return this.add(g, color, this.m4(x, y, z, rot.rx, rot.ry, rot.rz, w, h, d));
  }

  quad(x, y, z, w, h, color, rot) {
    rot = rot || {};
    const g = this._geo('quad', () => new this.T.PlaneGeometry(1, 1).toNonIndexed());
    return this.add(g, color, this.m4(x, y, z, rot.rx, rot.ry, rot.rz, w, h, 1));
  }

  // half-torus arch, lying in the XY plane, opening downward
  arc(x, y, z, r, tube, color, rot) {
    rot = rot || {};
    const g = this._geo('arc', () => new this.T.TorusGeometry(1, 0.1, 4, 12, Math.PI).toNonIndexed());
    return this.add(g, color, this.m4(x, y, z, rot.rx, rot.ry, rot.rz, r, r, r * (tube || 1) * 0.35));
  }

  finish(matOpts) {
    const T = this.T;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    const mat = new T.MeshLambertMaterial(Object.assign({ vertexColors: true, flatShading: true }, matOpts || {}));
    const m = new T.Mesh(g, mat);
    m.frustumCulled = true;
    m.userData.tris = this.tris;
    return m;
  }
}

// Gradient sky dome with a sun disc + glow. Follows the camera each frame.
export function makeSky(THREE, p) {
  const uniforms = {
    uTop: { value: new THREE.Color(p.top) },
    uMid: { value: new THREE.Color(p.mid) },
    uBot: { value: new THREE.Color(p.bottom) },
    uSunDir: { value: new THREE.Vector3(p.sunDir[0], p.sunDir[1], p.sunDir[2]).normalize() },
    uSunColor: { value: new THREE.Color(p.sunColor || '#ffffff') },
    uSunSharp: { value: p.sunSharp === undefined ? 140 : p.sunSharp },
    uSunSize: { value: p.sunSize === undefined ? 0.9993 : p.sunSize },
    uGlow: { value: p.glow === undefined ? 0.55 : p.glow },
    uBands: { value: p.bands === undefined ? 0.0 : p.bands }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uTop, uMid, uBot, uSunColor, uSunDir;
      uniform float uSunSharp, uSunSize, uGlow, uBands;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(uBot, uMid, smoothstep(-0.08, 0.20, h));
        col = mix(col, uTop, smoothstep(0.12, 0.85, h));
        float sd = max(dot(d, uSunDir), 0.0);
        col += uSunColor * pow(sd, uSunSharp) * uGlow;
        float disc = smoothstep(uSunSize, uSunSize + 0.00035, sd);
        col += uSunColor * disc * 1.6;
        if (uBands > 0.5) {
          float b = smoothstep(0.55, 0.95, sin(h * 90.0) * 0.5 + 0.5) * smoothstep(0.02, 0.25, h);
          col = mix(col, uMid * 1.06, b * 0.35);
        }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18), mat);
  sky.scale.setScalar(1400);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  sky.userData.follow = true;
  return sky;
}

// Simple low-poly rider silhouette, only for scale in the preview harness.
// The real character is built by the character task.
export function makeRider(THREE) {
  const g = new THREE.Group();
  const B = new Batch(THREE, { vary: 0.03, seed: 7 });
  const dark = '#1c1f2b';
  // deck
  B.box(0, 0.09, 0, 0.62, 0.05, 0.26, '#2b2f3a');
  // wheels
  B.cyl(-0.2, 0.045, 0, 0.045, 0.045, 0.07, 8, '#15161c', { rz: Math.PI / 2 });
  B.cyl(0.2, 0.045, 0, 0.045, 0.045, 0.07, 8, '#15161c', { rz: Math.PI / 2 });
  // legs
  B.boxB(-0.12, 0.11, 0, 0.13, 0.5, 0.16, dark, { rx: 0.25 });
  B.boxB(0.13, 0.11, 0, 0.13, 0.48, 0.16, dark, { rx: -0.3 });
  // torso
  B.boxB(0, 0.58, 0.02, 0.4, 0.55, 0.24, '#252a38', { rx: 0.12 });
  // arms
  B.boxB(-0.24, 0.72, 0.02, 0.11, 0.42, 0.11, dark, { rz: 0.5, rx: 0.2 });
  B.boxB(0.24, 0.72, 0.02, 0.11, 0.42, 0.11, dark, { rz: -0.5, rx: 0.2 });
  // head
  B.sphere(0, 1.24, 0.04, 0.135, 8, '#20232f');
  // cap
  B.cyl(0, 1.31, 0.04, 0.14, 0.145, 0.07, 8, '#15161c');
  const m = B.finish();
  g.add(m);
  return g;
}

// ---- glowing architectural lines with a graduated halo ----------------------
// The whole city's detail drawn as light: a crisp core line plus a soft falloff either side, baked once
// into ONE merged mesh with ONE shared material, so a level pays one draw call for every window frame,
// band and cornice in it. No per-frame outline pass, no per-building mesh.
let GLOWTEX = null;
function glowTex(T) {
  if (GLOWTEX) return GLOWTEX;
  const c = document.createElement('canvas'); c.width = 64; c.height = 4;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0.00, 'rgba(255,255,255,0)');
  gr.addColorStop(0.34, 'rgba(255,255,255,0.10)');
  gr.addColorStop(0.44, 'rgba(255,255,255,0.55)');
  gr.addColorStop(0.495, 'rgba(255,255,255,1)');
  gr.addColorStop(0.505, 'rgba(255,255,255,1)');
  gr.addColorStop(0.56, 'rgba(255,255,255,0.55)');
  gr.addColorStop(0.66, 'rgba(255,255,255,0.10)');
  gr.addColorStop(1.00, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 4);
  GLOWTEX = new T.CanvasTexture(c);
  GLOWTEX.wrapS = GLOWTEX.wrapT = T.ClampToEdgeWrapping;
  return GLOWTEX;
}

export class GlowLines {
  constructor(THREE, opts = {}) {
    this.T = THREE;
    this.pos = []; this.uv = []; this.col = [];
    this.segs = 0;
    this._c = new THREE.Color();
    this._a = new THREE.Vector3(); this._b = new THREE.Vector3();
    this._d = new THREE.Vector3(); this._s = new THREE.Vector3();
  }
  seg(ax, ay, az, bx, by, bz, core, halo, color, nx, ny, nz) {
    const T = this.T, a = this._a.set(ax, ay, az), b = this._b.set(bx, by, bz);
    const d = this._d.subVectors(b, a).normalize();
    const s = this._s.set(nx, ny, nz).cross(d).normalize();
    if (!isFinite(s.x) || s.lengthSq() < 1e-6) s.set(1, 0, 0);
    const h = core * 0.5 + halo;
    const c = this._c.set(color);
    const v = [[a.x - s.x * h, a.y - s.y * h, a.z - s.z * h, 0, 0], [a.x + s.x * h, a.y + s.y * h, a.z + s.z * h, 1, 0],
               [b.x - s.x * h, b.y - s.y * h, b.z - s.z * h, 0, 1], [b.x + s.x * h, b.y + s.y * h, b.z + s.z * h, 1, 1]];
    for (const i of [0, 1, 2, 1, 3, 2]) { const p = v[i]; this.pos.push(p[0], p[1], p[2]); this.uv.push(p[3], p[4]); this.col.push(c.r, c.g, c.b); }
    this.segs++;
    return this;
  }
  // one building: corner verticals, floor bands, a cornice, and window mullions on the road-facing side
  building(cx, yBase, cz, w, h, d, color, faceSign, opts) {
    const o = opts || {};
    const core = o.core || 0.10, halo = o.halo || 0.34;
    const floorH = o.floorH || 3.6, bayW = o.bayW || 2.9;
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, y1 = yBase + h;
    // four corner verticals (two normals each: they are seen from two sides)
    for (const [px, pz, nx, nz] of [[x0, z0, -1, 0], [x1, z0, 1, 0], [x0, z1, -1, 0], [x1, z1, 1, 0]])
      this.seg(px, yBase, pz, px, y1, pz, core, halo, color, nx, 0, nz);
    // floor bands on the face that looks at the road, plus the two ends
    const fx = faceSign >= 0 ? x1 : x0, nx = faceSign >= 0 ? 1 : -1;
    let n = 0;
    for (let y = yBase + floorH; y < y1 - 0.4 && n < 12; y += floorH, n++) {
      this.seg(fx, y, z0, fx, y, z1, core, halo, color, nx, 0, 0);
      this.seg(x0, y, z1, x1, y, z1, core * 0.8, halo * 0.7, color, 0, 0, 1);
    }
    // cornice
    this.seg(x0, y1 - 0.16, z1, x1, y1 - 0.16, z1, core * 1.15, halo * 1.2, color, 0, 0, 1);
    this.seg(fx, y1 - 0.16, z0, fx, y1 - 0.16, z1, core * 1.15, halo * 1.2, color, nx, 0, 0);
    // window mullions
    let m = 0;
    for (let z = z0 + bayW; z < z1 - 0.3 && m < 8; z += bayW, m++) this.seg(fx, yBase + 0.2, z, fx, y1 - 0.5, z, core * 0.75, halo * 0.8, color, nx, 0, 0);
    return this;
  }
  finish(opts) {
    const T = this.T, o = opts || {};
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    const mat = new T.MeshBasicMaterial({
      map: glowTex(T), vertexColors: true, transparent: true, blending: T.AdditiveBlending,
      depthWrite: false, side: T.DoubleSide, fog: false, opacity: o.opacity === undefined ? 0.85 : o.opacity
    });
    const mesh = new T.Mesh(g, mat);
    mesh.frustumCulled = true;
    mesh.renderOrder = 2;
    mesh.userData.glowSegs = this.segs;
    return mesh;
  }
}
