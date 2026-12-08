import { buildCity, applyCityEnv } from './api/city.js';
import { setCorridor } from './cities/kit.js';
import * as THREE from 'three';
import { buildRider } from './rider/RiderRig.js';
import { createBoard, DECK as BDECK } from './rider/board.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { LV, SPD, NAMES, NAMES_AR, THEME } from './config/DifficultyTable.js';
import { CameraConfig as CC } from './config/CameraConfig.js';
import { GameConfig, PowerUpColors } from './config/GameConfig.js';
import { buildNeonRunner } from './neon-runner.js';
import { buildNeonCar, eraParams, CAR_NEON, newCar, makeCarDeck } from './neon-cars.js';
import { QualityProfiles } from './config/QualityProfiles.js';
import { validateTrack } from './TrackValidator.js';
import { validateObstacles, JUMP_CLEAR, coinHitsObstacle } from './ObstacleValidator.js';
import { buildShape, placeShape, ACCEPTED as SHAPE_NAMES, requiredRadius } from './api/shapes.js';
const __t0 = performance.now(); const __marks = (window.__marks = {}); const mark = n => { __marks[n] = Math.round(performance.now() - __t0); };
let lastLockerS = -1e9; const lockerOK = sw => { if (sw - lastLockerS > 120) { lastLockerS = sw; return true; } return false; }; /* one LOCKER sign in view: >=120 m between any two (gantries and tower panels) */
let lastLane = [-1e9, -1e9, -1e9], lastKeptS = -1e9, lastObsS = -1e9, pendingExit = null, prevObsTail = [], prevChunkKeptS = -1e9; const SGN = 1; let elecMat = null; const DZ = .35;
const geoPool = new Map(); let geoCreated = 0; const geoSrc = {}; const gs = k => { geoSrc[k] = (geoSrc[k] || 0) + 1; };
function poolGet(key, make, batch = 3) { let l = geoPool.get(key); if (l && l.length) return l.pop(); if (!l) geoPool.set(key, l = []); for (let k = 0; k < batch; k++) { geoCreated++; gs('poolGet:' + key); const g = make(); g.userData.pooled = key; l.push(g); } return l.pop(); }
function poolPut(g) { let l = geoPool.get(g.userData.pooled); if (!l) geoPool.set(g.userData.pooled, l = []); l.push(g); }
const coneGeo = new THREE.ConeGeometry(.34, .85, 8); coneGeo.userData.shared = 1;

const $ = id => document.getElementById(id);
const canvas = $('c');
const gl2 = (() => { try { return document.createElement('canvas').getContext('webgl2'); } catch (e) { return null; } })();
if (!gl2) { $('start').classList.add('hidden'); $('nogl').classList.remove('hidden'); throw new Error('WebGL2 unsupported'); }

/* main 01:49 (third lane): no build number anywhere, so nobody can say which build a report is about. The stamp is compiled in
   by vite (__BUILD__), shown small under the menu title, and readable as window.__build. */
window.__build = typeof __BUILD__ === 'string' ? __BUILD__ : 'dev'; try { const _b = document.getElementById('build'); if (_b) _b.textContent = window.__build; } catch (e) {}
const TEST = location.search.includes('test');
/* ?nodeath=1: a TEST BUILD for the owner - he rides the road end to end and nothing ends the run. The flag only exists when it is in
   the URL, so the shipped game is unchanged; no forked codebase, and the mode cannot leak into a normal load. */
const NODEATH = /[?&]nodeath/.test(location.search);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x05070f, 1); renderer.setClearAlpha(1); /* composer path: an alpha-0 clear hands the composite a transparent frame (proved: magenta page background showed straight through) */
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const EXPOSURE = 0.95; /* 1.15 with the road at 0xffe8dc clipped the highlights to a flat cream sheet; 0.95 keeps detail in them */
renderer.toneMappingExposure = EXPOSURE;
const scene = new THREE.Scene();
const FOG = new THREE.Color(0x4a2238);
const FOG_DENSITY = 0.0052; /* 0.0075 put 43% fog on the world at 100 m and 90% at 200 m; 0.0035 roughly halves that and leaves the far street readable */
scene.fog = new THREE.FogExp2(FOG, FOG_DENSITY);
const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 900);

/* ground far below the track. Without it the world simply stops at the horizon and the sky's underside shows through as a
   hard band. Fog-affected and centred on the player, so its own edge is never in view. */
const groundPlane = new THREE.Mesh(new THREE.CircleGeometry(880, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x060812, fog: true }));
groundPlane.frustumCulled = false; groundPlane.position.y = -55; scene.add(groundPlane);

// ---------- constants
let AHEAD = 400; let PROFILE = new URLSearchParams(location.search).get('q') || localStorage.getItem('lr6q') || 'HIGH'; if (!QualityProfiles[PROFILE]) PROFILE = 'HIGH'; AHEAD = QualityProfiles[PROFILE].lookAhead;
const DS = 2, CHUNK = 20, LANE = 2.4, HALF = 5.4, RIDER_H = 1.62; /* rider height used by the collision, so the slide can cut the hitbox to 40% */
const G = 9.81;
const levelAt = d => { let l = 0; for (let i = 0; i < 6; i++) if (d >= LV[i]) l = i; return l; };
/* difficulty inside a level (main 5:16, Hany's words): first 20% easy, middle medium, last 20% hard, and each level starts
   where the one before it ended so difficulty never resets. GAP[level] = [first 20%, middle, last 20%] in metres between hazards. */
const GAP = [[71.0, 53.2, 42.6], [57.0, 42.8, 34.2], [50.9, 38.2, 30.6], [51.0, 38.3, 34.1], [56.4, 42.3, 40.8], [70.4, 52.8, 52.8]]; /* main 02:23, Sonic curve, calibrated: the generator places more than one obstacle per gap (pairs from L3, gap fill in the last fifth), so these are the base gaps divided down to land the MEASURED hazard rate on 0.70/0.99/1.29/1.49/1.61/1.67 per second. */ /* main 02:23, Sonic curve: pressure measured in hazards per SECOND, not per 100 m. Level averages 0.70/0.99/1.29/1.49/1.61/1.67 per second, first fifth at 0.75x the average, last fifth at 1.25x capped at 1.67 (the 0.60 s warning floor). Every gap here is speed / target rate. */ /* L5/L6 gaps widened at 01:51 (Ghazal via main): at 62 and 72.5 m/s the old 26 m and 25 m gaps gave 0.42 s and 0.34 s of warning, the second under the 0.35 s reaction floor. New worst cases: L5 31/62 = 0.500 s, L6 36/72.5 = 0.497 s. */
const lvlProg = s => { const l = levelAt(s), a = LV[l], b = l < 5 ? LV[l + 1] : 15000; return Math.max(0, Math.min(1, (s - a) / (b - a))); };
const gapAt = s => { const l = levelAt(s), t = lvlProg(s), g = GAP[l]; return t < .2 ? g[0] : t > .8 ? g[1] + (g[2] - g[1]) * ((t - .8) / .2) : g[0] + (g[1] - g[0]) * ((t - .2) / .6); };
/* SPEED PATCH (main 00:20, from the Sonic benchmark, confirmed against this build): the SPD table and every top speed
   stay exactly as they were. What changes is where a level starts and how it gets to the top. BASE is 0.70 x that level's top
   (20.3/24.9/30.1/36.1/43.4/50.8) instead of the old ~0.90, so there is road to accelerate through; ACCEL is 0.15 x top per
   second (4.35/5.30/6.45/7.70/9.30/10.88 m/s^2), which is 2.0 s from base to top. jumpVelocity, gravity, slideDuration,
   lane speed, input buffer, hearts and density are untouched. */
const BASE = SPD.map(([a, b]) => Math.round(b * .70 * 10) / 10);
const ACCEL = SPD.map(([a, b]) => Math.round(b * .469 * 100) / 100); /* main 02:24 (owner: «نفس وصوله لاقصي سرعه»): the Sonic rule - top speed / 2.13 s, a flat linear ramp, no easing. 13.62/16.67/20.19/24.18/29.11/34.04 m/s^2 against the old 0.15 x top. */
const speedAt = d => { const l = levelAt(d), a = LV[l], b = l < 5 ? LV[l + 1] : LV[5] + 3000, t = Math.min(1, (d - a) / (b - a)); const u = Math.max(0, Math.min(1, (t - .7) / .3)); return BASE[l] + (SPD[l][1] - BASE[l]) * u; }; /* hold the level's base speed, then +1.5 over its last 30% (main 3:20) */ /* gradient inside every level, including L6 (ramps 35 -> 42 over its first 3 km) */
const reactAt = d => { const l = levelAt(d), r = GameConfig.reactionMin; return r.L1 + (r.L6 - r.L1) * (l / 5); };
const accelAt = d => ACCEL[levelAt(d)];
/* gap floor (main 00:20): derived, not hand-set - top speed x (reactionMin + 0.115 s lane time), which is 19.3/21.8/24.3/27.6/30.7/33.7 m.
   It is a safety clamp only: a row that already sits tighter than this at that level's speed is pushed back to it, and nothing else moves.
   Today every GAP band is already above its floor (L4 28 vs 27.6, L5 31 vs 30.7, L6 36 vs 33.7), so the clamp is inert until a gap is tightened. */
const LANE_T = .115;
const gapFloor = d => { const l = levelAt(d); return SPD[l][1] * (reactAt(d) + LANE_T); }; /* reaction floor per level: 0.55 s in L1 down to 0.35 s in L6 */


// ---------- sky
const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { sunDir: { value: new THREE.Vector3(0.1, 0.12, -1).normalize() }, hor: { value: new THREE.Vector3(1, .42, .16) }, mid: { value: new THREE.Vector3(.62, .22, .38) }, topc: { value: new THREE.Vector3(.07, .05, .16) } },
  vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 v;uniform vec3 sunDir,hor,mid,topc;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*vn(p);p*=2.03;a*=.5;}return r;}
  void main(){float h=v.y;
   vec3 top=topc,low=vec3(.05,.03,.13);
   vec3 c=h>0.?mix(hor,mix(mid,top,smoothstep(.15,.7,h)),smoothstep(0.,.25,h)):mix(hor*.75,hor*.35,smoothstep(0.,-.4,h));
   float s=max(dot(normalize(v),sunDir),0.);c+=vec3(.45,.85,1.)*pow(s,40.)*.65+vec3(.85,.95,1.)*pow(s,900.)*1.3;
   float st=step(.9985,fract(sin(dot(floor(v.xz*260.+v.y*90.),vec2(12.9898,78.233)))*43758.5))*smoothstep(.3,.8,h);c+=st*.6;
   if(h>0.){vec2 cp=v.xz/(h+.28)*1.6;float cl=smoothstep(.42,.78,fbm(cp+vec2(3.,1.)));float lit=pow(max(dot(normalize(v),sunDir),0.)*.5+.5,3.);vec3 cc=mix(mid*.7,hor*1.5,lit);c=mix(c,cc,cl*smoothstep(.0,.16,h)*(1.-smoothstep(.42,.78,h))*.92);}
   // haze band hugging the horizon: gives the flat gradient depth
   c=mix(c, mix(hor,vec3(.45,.95,1.),.55), smoothstep(.10,.0,h)*.28);
   // main 23:29: a NARROW bright cyan-teal band sitting right on the skyline, falling off fast both ways, instead of one wide soft glow
   float band=smoothstep(.008,.030,h)*(1.-smoothstep(.032,.080,h));
   c=mix(c,vec3(.09,.82,.95),band*.80);
   // distant skyline: blocky silhouettes so the horizon reads as a city, not a colour ramp
   float az=atan(v.z,v.x);
   float bi=floor(az*9.0);
   float bh=.018+.055*fract(sin(bi*12.9898)*43758.5453)+.02*step(.6,fract(sin(bi*4.1)*1234.5));
   if(h>-.02 && h<bh) c=mix(c,vec3(.045,.028,.045),smoothstep(bh,bh-.006,h)*.92);
   gl_FragColor=vec4(c,1.);}`
}));
scene.add(sky);
// ---------- mid parallax layer: a ring of distant silhouettes between the sky and the play world. It is anchored to the
// camera and turns slowly with distance travelled, so it reads as a plane further away than the level geometry (one draw
// call, unlit, no lighting cost).
const skyline = (() => {
  const parts = [], rs = mulberry(20261206);
  const pal = [0x0b0f22, 0x141033, 0x1a0f2a, 0x0d1428, 0x161030, 0x0a0e1e, 0x181030].map(c => new THREE.Color(c));
  const tint = (g, c) => { const n = g.attributes.position.count, col = new Float32Array(n * 3); for (let k = 0; k < n; k++) { col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };
  const add = (g, x, y, z, c) => { g.translate(x, y, z); parts.push(tint(g.index ? g.toNonIndexed() : g, c)); };
  const win = new THREE.Color(0x7ef2ff);
  for (let i = 0; i < 140; i++) {
    const a = i / 140 * Math.PI * 2 + rs() * .03, r = 170 + rs() * 110, cx = Math.cos(a) * r, cz = Math.sin(a) * r, c = pal[(rs() * pal.length) | 0], t = rs(), th = -(a + Math.PI / 2), nx = -Math.cos(a), nz = -Math.sin(a);
    const add2 = (g, x, y, z, col) => { g.rotateY(th); add(g, cx + x * -Math.sin(a), y, cz + x * Math.cos(a), col); };
    const wins = (w, h, d, base) => { const n = 2 + ((rs() * 3) | 0); for (let k = 0; k < n; k++) if (rs() < .8) { const g = new THREE.BoxGeometry(w * .8, 1.1, .3); g.rotateY(th); add(g, cx + nx * (d / 2 + .25), base + 5 + rs() * (h - 10), cz + nz * (d / 2 + .25), win); } };
    if (t < .5) { const w = 18 + rs() * 26, h = 36 + rs() * 60, d = 14 + rs() * 16; add2(new THREE.BoxGeometry(w, h, d), 0, h / 2 - 40, 0, c); add2(new THREE.CylinderGeometry(2.2, 2.2, 3.5, 8), w * .25, h - 40 + 1.8, 0, pal[(i + 2) % pal.length]); if (rs() < .5) add2(new THREE.BoxGeometry(w * .5, 5, d * .7), -w * .2, h - 40 + 2.5, 0, c); wins(w, h, d, -40); }
    else if (t < .66) { const h = 70 + rs() * 40; add(new THREE.CylinderGeometry(2.6, 3.2, h, 8), cx, h / 2 - 40, cz, c); add(new THREE.CylinderGeometry(4.2, 4.2, 1.4, 8), cx, h * .72 - 40, cz, c); add(new THREE.ConeGeometry(3.4, 13, 8), cx, h - 40 + 6.5, cz, c); add(new THREE.SphereGeometry(1.1, 6, 4), cx, h - 40 + 14, cz, c); }
    else if (t < .8) { const w = 34 + rs() * 22, h = 24 + rs() * 16; add2(new THREE.BoxGeometry(w, h, w * .8), 0, h / 2 - 40, 0, c); add(new THREE.SphereGeometry(w * .28, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), cx, h - 40, cz, c); wins(w, h, w * .8, -40); }
    else if (t < .9) { const h = 70 + rs() * 40; add(new THREE.BoxGeometry(1.6, h, 1.6), cx, h / 2 - 40, cz, c); add2(new THREE.BoxGeometry(22, 1, 1), 0, h - 46, 0, c); add2(new THREE.BoxGeometry(15, 1, 1), 0, h - 54, 0, c); }
    else { const w = 16 + rs() * 22, h = 60 + rs() * 70, d = 14 + rs() * 12; add2(new THREE.BoxGeometry(w, h, d), 0, h / 2 - 40, 0, c); wins(w, h, d, -40); }
  }
  const geo = mergeGeometries(parts); parts.forEach(g => g.dispose());
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  m.frustumCulled = false; m.renderOrder = -1; scene.add(m); window.__skyline = m; return m;
})();

const hemi = new THREE.HemisphereLight(0x66e6ff, 0x2a1050, 0.36); scene.add(hemi);
{ const pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene(); es.add(new THREE.Mesh(sky.geometry, sky.material)); scene.environment = pm.fromScene(es, 0, .1, 1000).texture; scene.environmentIntensity = .32; }
const sun = new THREE.DirectionalLight(0x7fd8ff, 0.30); sun.position.set(30, 40, -120); scene.add(sun);
/* ---- six city modules: one per level, built by main's city task and mounted here (main 9:32).
   The module brings its own sky sphere, so the game sky and its skyline layer step aside while a city is mounted. */
const cityRoot = new THREE.Group(); cityRoot.name = 'cityRoot'; scene.add(cityRoot);
const cityBig = [];
let curCity = null; window.__city = () => (curCity ? { name: curCity.meta && curCity.meta.id, stats: curCity.stats, env: curCity.env } : null);
/* road corridor in the city's own local XZ (main 02:2x). The city is pinned to the player's frame every
   frame, so the corridor is the track polyline rotated into that frame. The kit hook asks for a push
   vector for every part taller than 3 m and moves that part just clear of the corridor, so the street
   wall stays continuous and nothing is deleted. */
function cityCorridor() {
  const f0 = sample(S.s);
  const ry = Math.atan2(-f0.F.x, -f0.F.z), c = Math.cos(ry), sn = Math.sin(ry);
  const poly = [];
  for (const f of pts) {
    const d = f.s - S.s;
    if (d < -140 || d > 940) continue;
    const dx = f.p.x - f0.p.x, dz = f.p.z - f0.p.z;
    poly.push([dx * c - dz * sn, dx * sn + dz * c]);
  }
  const M = HALF + 3, MARGIN = 2;
  return function (x, z, r) {
    let best = 1e9, bx = 0, bz = 0;
    for (let i = 0; i < poly.length - 1; i++) {
      const a = poly[i], b = poly[i + 1];
      const vx = b[0] - a[0], vz = b[1] - a[1];
      const wx = x - a[0], wz = z - a[1];
      const L2 = vx * vx + vz * vz || 1;
      let t = (wx * vx + wz * vz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = a[0] + vx * t, pz = a[1] + vz * t;
      const dd = Math.hypot(x - px, z - pz);
      if (dd < best) { best = dd; bx = px; bz = pz; }
    }
    const need = M + MARGIN + r;
    if (best >= need) return null;
    let nx = x - bx, nz = z - bz;
    const L = Math.hypot(nx, nz);
    if (L < 1e-4) { nx = 1; nz = 0; } else { nx /= L; nz /= L; }
    const push = need - best;
    return [nx * push, nz * push];
  };
}
function swapCity(l) {
  if (curCity) { cityRoot.remove(curCity.group); try { curCity.dispose && curCity.dispose(); } catch (e) { } curCity = null; }
  setCorridor(cityCorridor());
  const c = buildCity(THREE, l, { roadHalfWidth: HALF, length: 900, seed: ((S && S.trackSeed) || 777) * 7 + l * 13 });
  setCorridor(null);
  if (!c) { sky.visible = true; if (window.__skyline) window.__skyline.visible = true; return null; }
  curCity = c; cityRoot.add(c.group);
  /* main 12:44: at s=330 the level city's own near blocks are huge blurred white grids sitting in front of everything the
     city module built - vertex-coloured facades lit by the hemisphere light. The level city keeps its silhouette and the
     props that ride in the same merged mesh (poles, gantries, signs), but its facades go dark, so the lit city in frame is
     the module's. Done here, on the level city, not in the module. */
  /* Our own sky stays: it is the tuned one, and the module sky spheres are 1400 across against a 900 far plane,
     which is why they came out black. Any module sky is hidden and our sky takes the module's horizon, mid and sun
     direction, so each level still reads as its own place. */
  /* A module that ships its own sky keeps it: its glow and bands are part of the level's look. The sphere is 1400 across
     against a 900 far plane, so it is scaled to 600 to sit inside the frustum (its shader only reads direction, so the
     radius does not change the picture). Modules without a sky fall back to our own sky carrying their colours. */
  /* Measured at 5090 (probe10): the module sky spheres leave a hole that renders pure black (the glass/mountain sky
     only covers part of the frame), while the game's own sky covers it. So the game sky is always the one drawn, and it
     takes the module's top, mid, horizon and sun direction - the level keeps its own palette, without black holes. */
  let moduleSky = 0;
  c.group.traverse(o => { if (o.isMesh && o.material && o.material.uniforms && o.material.uniforms.uTop) { o.visible = false; moduleSky++; } });
  window.__cityEnv = applyCityEnv(c.env, { scene, hemi, sun, tgt });
  /* main 10:04: the camera must never sit inside a city mesh. The glass module (and the others) carry backdrop slabs
     that are hundreds of metres across with a dozen triangles; when the road climbs into one, its face fills the frame.
     Any mesh whose footprint is backdrop-scale is hidden only while the camera is inside its box, so the backdrop stays
     where it belongs (far behind the play area) and the frame never goes black. */
  cityBig.length = 0;
  cityRoot.updateMatrixWorld(true);
  { const inv = new THREE.Matrix4().copy(cityRoot.matrixWorld).invert(), bb = new THREE.Box3(), sz = new THREE.Vector3();
    c.group.traverse(o => { if (!o.isMesh || !o.geometry) return; if (o.material && o.material.uniforms && o.material.uniforms.uTop) return;
      bb.setFromObject(o); if (bb.isEmpty()) return; bb.getSize(sz);
      /* only the flat backdrop slabs: a dozen triangles with a footprint hundreds of metres across. A merged city batch
         also has a huge box but carries thousands of triangles, and hiding it would erase the whole level. */
      const tris = o.geometry.index ? o.geometry.index.count / 3 : (o.geometry.attributes.position ? o.geometry.attributes.position.count / 3 : 1e9);
      if (tris <= 36 && (sz.x > 250 || sz.z > 250) && sz.y > 25) { const b = bb.clone().applyMatrix4(inv); cityBig.push({ mesh: o, box: b }); } }); }
  sky.visible = true; if (window.__skyline) window.__skyline.visible = true;
  { const e = c.env && c.env.sky;
    if (e && tgt) { const cB = new THREE.Color(e.bottom), cM = new THREE.Color(e.mid); tgt.hor.set(cB.r, cB.g, cB.b); tgt.mid.set(cM.r, cM.g, cM.b); /* BUG FIX: these were Vector3.set('#hex') -> NaN, which is why the sky never took any colour */ if (e.top) { const cT = new THREE.Color(e.top); sky.material.uniforms.topc.value.set(cT.r, cT.g, cT.b); } /* same NaN bug as hor/mid: Vector3.set('#hex') */ if (e.sunDir) sky.material.uniforms.sunDir.value.set(e.sunDir[0], e.sunDir[1], e.sunDir[2]).normalize(); }
    if (window.__cityEnv) window.__cityEnv.skyFromGame = true;
    blendTheme(1); }
  return c;
}
window.__swapCity = swapCity;

// ---------- textures
function roadTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#05070a'; g.fillRect(0, 0, 256, 256); /* main 01:55 (Ghazal's build): the base fill WAS the road's darkness - a near-black 0.09 albedo carried the whole pixel. Only the base tone moves; markings, hazard stripes, joints, fasteners untouched. */
  g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); for (let i = 0; i < 1800; i++) g.rect(Math.random() * 256, Math.random() * 256, 2, 2); g.fill(); /* one batched path: 1800 separate fillStyle parses cost seconds on a software rasterizer */
  /* owner 02:00 «يتشال اي خطوط» then «هي خطوط تحديد الطريق علي الحواف وخلاص»: the road surface carries NO painted marking any
     more - no lane dashes, no hazard-striped border, no panel joints, no maintenance covers. Grain only. The only lines on the
     ground are the cyan edge lines, which are geometry, not texture. */
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace; return t;
}
mark('t_road');
function LANE_PX(l) { return 128 + l * LANE / (HALF * 2) * 256; }
const _rt = roadTex(); const roadMat = new THREE.MeshStandardMaterial({ map: _rt, emissiveMap: null, emissive: 0x000000, roughness: .98, metalness: 0, envMapIntensity: 0 }); /* art port 2026-12-08 (ART-PATCH-2026-12-08.md, item 1): the deck is matte black and unlit - no emissive, no specular, no env response. The wet look came from a specular wash that turned the asphalt into a teal sheet. */ /* main 01:07: .38 roughness lit the whole road with a specular wash from the sky light and turned the near-black asphalt grey - the wet look comes from the smears and the bloom, not from a shiny slab */ /* main 01:05 (owner: «الاضاءه والجوده مش احسن حاجه», then «انا عايز النعومه»): .92 roughness made the asphalt matte, so every light sat ON it as a flat patch. At .34 it answers the kerb bars, the coins and the sky with a soft specular smear - the wet look, no extra geometry. */ /* emissiveMap removed at 01:55: with the map on, the emissive multiplied the same near-black texture and never reached the road. The emissive is now flat, and ROAD_EMIS below is what actually sets it every theme change. */
const deckMat = new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: .7, metalness: .15, side: THREE.DoubleSide }); /* light deck: on near-black asphalt the old dark deck disappeared */
const orangeMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0ea5b7, emissiveIntensity: 1.15, roughness: .35 }); /* main 13:08: 2.0 sat far above the bloom gate, so every lamp head, tunnel lamp and kerb post clipped to pure white and the halos merged into one long white sheet. 1.15 keeps the lamp head the bright part without clipping. */
const postMat = new THREE.MeshStandardMaterial({ color: 0x9fd6e6, emissive: 0x2f7f93, emissiveIntensity: .18, roughness: .6 }); /* main 13:34: emissive .5->.18 moved the warm band not at all (24,595 -> 24,501 warm px), so road-wet reads the material COLOUR and ignores intensity. The post is cool now, so it cannot feed a warm streak; it reads as a reflector by shape and position. */ /* main 13:32: road-wet colours every streak from its emitter, so at .5 each kerb post threw a 15-20 m warm wedge down the road (measured 24,595 warm px at s=226, 523 with the module removed). .18 keeps the reflector readable and starves the streak. */ /* main 13:08: the reflector posts had the lamp head's cyan at the same peak, so a run every 15 m on both kerbs read as one continuous object. Warm and dim, and they stop merging. */
const blueMat = new THREE.MeshStandardMaterial({ color: 0x4aa8ff, emissive: 0x2a7aff, emissiveIntensity: 2 });
const steel = new THREE.MeshStandardMaterial({ color: 0x1b1a22, roughness: .5, metalness: .8 });
const hazard = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#17141a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffffff';
  for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(i * 16, 64); g.lineTo(i * 16 + 8, 64); g.lineTo(i * 16 + 40, 0); g.lineTo(i * 16 + 32, 0); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
})();
mark('t_lane');

const winTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#0c0a10'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const r = Math.random(); g.fillStyle = r < .14 ? '#ff9a3a' : r < .2 ? '#5ab4ff' : '#17141d'; g.fillRect(x * 16 + 3, y * 8 + 2, 10, 4); }
  g.fillStyle = '#26232e'; for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 2, 128);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
/* six cities (main 5:38 item 3): one window atlas per level, so the skyline reads as a different place instead of one city recoloured */
const WIN_PAL = [[['#ff9a3a', '#ffd08a'], '#17141d', .17], [['#ff5a3a', '#ffb08a'], '#1a1418', .15], [['#6ab4ff', '#a0d8ff'], '#12161f', .2], [['#ffa040', '#7ab4ff'], '#101420', .15], [['#ff4a2a', '#ffb060'], '#1a0f0d', .12], [['#c060ff', '#ff60c0'], '#171020', .22]];
const winTexes = WIN_PAL.map(([lit, unlit, dens]) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = unlit; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const r = Math.random(); g.fillStyle = r < dens * .7 ? lit[0] : r < dens ? lit[1] : unlit; g.fillRect(x * 16 + 3, y * 8 + 2, 10, 4); }
  g.fillStyle = '#26232e'; for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 2, 128);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
const ROAD_EMIS = [0x141a24, 0x141a24, 0x141a24, 0x141a24, 0x141a24, 0x141a24]; /* main 23:42: wet asphalt at night is colourless - every level gets the same neutral near-black, and all colour on the road comes from a light sitting on it */ /* all six at 0x1a1512 (main 01:55): applyTheme sets this every level change, so the constructor value never survives. Flat 0x1a1512 with no emissive map is ~7x the light of 0x2a2a2a multiplied by a 0.09 texture. */ /* L1 only: the asphalt's own glow was most of its brightness, so the tint alone could not separate the rider */
const WIN_GLOW = [1.3, 1.15, 1.05, 1.2, .95, 1.35], ROAD_TINT = [0x0a0a0b, 0x0a0a0b, 0x0a0a0b, 0x0a0a0b, 0x0a0a0b, 0x0a0a0b] /* L1 asphalt darkened (main 00:11): the rider and the lit road shared one warm hue and the figure sank into it. Only the road surface moved: buildings, curbs and sky keep the level's palette. */;
const THW = [[.55, 1.35], [.8, 1.1], [1.15, .8], [1.3, .9], [.7, 1.2], [1.45, 1.0]]; /* tower height/width multiplier per level */
const towerMat = new THREE.MeshStandardMaterial({ map: winTex, emissiveMap: winTex, emissive: 0xffffff, emissiveIntensity: 1.3, roughness: .5, metalness: .7 });
mark('t_win');
const glowTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 4; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 4); return new THREE.CanvasTexture(c); })();
const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0x22d3ee, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: .34 }); /* was .32 as a cheap bloom substitute; real bloom exists now, so the painted glow only bridges the gap between bar and reflection */
/* wet asphalt answer to the kerb (main 23:29): per-bar reflection quads, built with the chunk. Additive, vertex-alpha
   falloff across the width, so the road answers each bar instead of staying matte black under it. */
/* 2026-12-08 wet road, per-emitter columns (main 12:07): a reflection is a vertical smear hanging under its own light,
   never a tint across the road. The texture carries the fade (bright at the source end, gone 4 m toward the camera) and a
   high-frequency ripple so the column breaks into dashes like water instead of a smooth gradient. Colour comes from the
   material, one per emitter family, so these merge cleanly in bake(). */
const reflTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  /* 2026-12-08 (main 12:16): the bands were a ladder - 0..1 modulation cut the column into discrete bars. The ripple now only
     varies the brightness (0.72..1.0 of the fade) and the fade itself runs to zero, so the column is continuous and dies with
     distance instead of ending in a step. */
  for (let y = 0; y < 256; y++) { const v = y / 255, fade = Math.pow(v, 1.35) * (1 - Math.pow(v, 6)), band = .72 + .28 * Math.sin(y * .62 + Math.sin(y * .11) * 2.4);
    g.fillStyle = 'rgba(255,255,255,' + Math.min(1, Math.max(0, fade * band)).toFixed(3) + ')'; g.fillRect(0, y, 64, 1); }
  g.globalCompositeOperation = 'destination-in';
  const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.22, 'rgba(0,0,0,1)'); gr.addColorStop(.78, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); return t; })();
const reflMat = (hex, op) => new THREE.MeshBasicMaterial({ map: reflTex, color: hex, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
const kerbReflMat = reflMat(0x3fe6ff, .85);
const dashReflMat = reflMat(0x2a7a8c, .22); /* main 13:10: the additive smear behind each dash is what made the paint read as a light source */
/* 2026-12-08 (main 12:11, measured by the city agent): at 0.9 emissive the bloom composer clips anything that bright to white, and a road of additive dashes becomes a road of white bars. The dashes are painted BELOW the bloom threshold - #0f5f6b at full opacity, not additive - so the core never clips and the halo carries the glow. */
const dashMat = new THREE.MeshBasicMaterial({ color: 0x1d3f46, toneMapped: false, fog: false, side: THREE.DoubleSide }); /* main 13:10: 0x0f5f6b read as a teal light bar, not lane paint */ /* painted below the bloom gate, never additive: a road of additive dashes is a road of white bars */
const wetMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .45, color: 0x9a9a9a, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); /* main 13:27: this additive sheen quad was the hard-edged cream panel on the road at s=227 - its peak clipped to white and the quad has no edge falloff. Half the peak and a grey tint keep it under the gate. */
/* main 01:06 (the concept's wet road): long soft streaks over the whole asphalt, not just under the kerbs. One tiling texture,
   additive, tinted by the level's horizon colour, drawn over the road surface - the broad sheen the reference has, for one
   extra draw call per chunk and no extra geometry. */
const roadSheenTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 150; i++) { const x = Math.random() * 128, w = 0.6 + Math.random() * 2.4, y = Math.random() * 512, h = 40 + Math.random() * 300;
    const gr = g.createLinearGradient(x, y, x, y + h); const a = .05 + Math.random() * .16;
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,' + a.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(x, y, w, h); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
const roadSheenMat = new THREE.MeshBasicMaterial({ map: roadSheenTex, color: 0x2a3a4a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.0 }); /* main 01:58: the sheen wash lifted the whole road grey-blue and undid the black road, so it is off. The wet look has to come from narrow streaks under the lights that sit on the road - which is what the kerb-bar reflection quads and the coin smears already are. */
/* main 12:20 (owner): "the road goes teal with distance" - the asphalt has to stay black all the way to the horizon and only the
   lights get brighter. The deck's own light is additive (the glow band under the edge lines, the kerb columns, the dash smears),
   and additive light has no fog: every one of those layers held full strength to the horizon, so a kilometre of overlapping
   smears accumulated into a teal slab while the asphalt underneath stayed black. Each deck layer now fades out with view
   distance. The near road keeps the wet look, the far road goes black, and the lines and bars - which are not additive - stay lit. */
const fadeFar = (mat, near, far) => { const N = near.toFixed(1), F = far.toFixed(1);
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFadeD;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n\tvFadeD = - mvPosition.z;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFadeD;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n\tgl_FragColor.rgb *= 1.0 - smoothstep(' + N + ', ' + F + ', vFadeD);');
  };
  mat.needsUpdate = true; return mat; };
fadeFar(glowMat, 45, 165).name = 'glowBand';      /* the 1.7 m additive band inside each edge line - the widest deck light */
fadeFar(kerbReflMat, 40, 150).name = 'kerbColumns';  /* the per-emitter columns under the kerb bars */
fadeFar(dashReflMat, 40, 150).name = 'dashSmear';    /* the smear behind each lane dash */
mark('t_glow');
const tunnelMat = new THREE.MeshStandardMaterial({ color: 0x3a3440, roughness: .9, metalness: .1, side: THREE.DoubleSide, emissive: 0x15121a }); const tunnelLight = new THREE.MeshBasicMaterial({ color: 0xffb060, side: THREE.DoubleSide });
const whiteMat2 = new THREE.MeshBasicMaterial({ color: 0xf0f0f0 });
const glowBlue = glowMat.clone(); glowBlue.color.set(0x3a8aff);
const hazardW = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#2a8fff';
  for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(i * 16, 64); g.lineTo(i * 16 + 8, 64); g.lineTo(i * 16 + 40, 0); g.lineTo(i * 16 + 32, 0); g.fill(); }
mark('t_hazw');
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
const latticeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.clearRect(0, 0, 128, 128); g.strokeStyle = '#34303d'; g.lineWidth = 7; g.strokeRect(3, 3, 122, 122); g.lineWidth = 5; g.beginPath(); g.moveTo(3, 3); g.lineTo(125, 125); g.moveTo(125, 3); g.lineTo(3, 125); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(64, 3); g.lineTo(64, 125); g.moveTo(3, 64); g.lineTo(125, 64); g.stroke();
mark('t_haz');
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
const latticeMat = new THREE.MeshStandardMaterial({ map: latticeTex, alphaTest: .45, side: THREE.DoubleSide, roughness: .55, metalness: .8, color: 0xffffff, emissive: 0x1a0c06 });
mark('t_lattice');
const lockerTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#060a14'; g.fillRect(0, 0, 512, 160); g.strokeStyle = '#22d3ee'; g.lineWidth = 8; g.strokeRect(6, 6, 500, 148);
  g.fillStyle = '#22d3ee'; for (let i = 0; i < 3; i++) { g.fillRect(28 + i * 38, 34, 30, 92); g.fillStyle = '#060a14'; g.fillRect(36 + i * 38, 44, 14, 8); g.fillStyle = '#22d3ee'; }
  /* owner: no brand name in the game - lettering removed, board and doors kept */ /* centred inside the panel: the word used to start at a fixed x and lose its first letter on narrow panels */
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
const lockerMat = new THREE.MeshBasicMaterial({ map: lockerTex, toneMapped: false });
mark('t_locker');
const containerMat = new THREE.MeshStandardMaterial({ map: hazard, color: 0x6a5a50, roughness: .6, metalness: .7 });
const railMat = new THREE.MeshStandardMaterial({ color: 0x15131a, roughness: .5, metalness: .8, side: THREE.DoubleSide });
const stripMat = new THREE.MeshStandardMaterial({ color: 0x00d8ff, emissive: 0x00d8ff, emissiveIntensity: 2.1, side: THREE.DoubleSide }); /* main 23:29: bars were pale white-cyan blocks - a saturated tube colour at lower intensity, plus a narrower face (below), so the bar reads as light with dark between it */
const ghostOrange = stripMat, ghostBlue = new THREE.MeshStandardMaterial({ color: 0x4aa8ff, emissive: 0x2a7aff, emissiveIntensity: 2, side: THREE.DoubleSide });
const redLight = new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff1a1a, emissiveIntensity: 2.2 });
const cableMat = new THREE.MeshStandardMaterial({ color: 0x1a1820, roughness: .5, metalness: .8 });
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
const UP = new THREE.Vector3(0, 1, 0);
function rod(a, b, r, mat) { const d = b.clone().sub(a), len = d.length(); const m = new THREE.Mesh(cylGeo, mat); m.scale.set(r, len, r); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; }
// ---------- track generation
let pts, gen, rng, trackSeed = 0, carDeck = makeCarDeck(1); /* main 13:2x: the seventy-shape deck; re-dealt from the track seed at the start of every run */
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function frameAt(pos, yaw, pitch, roll) {
  const cp = Math.cos(pitch), F = new THREE.Vector3(Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp);
  const Rf = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw)), U0 = new THREE.Vector3().crossVectors(Rf, F).normalize();
  const R = Rf.clone().multiplyScalar(Math.cos(roll)).addScaledVector(U0, Math.sin(roll));
  const U = U0.clone().multiplyScalar(Math.cos(roll)).addScaledVector(Rf, -Math.sin(roll));
  return { p: pos.clone(), F, R, U, roll };
}
function resetTrack(seed) {
  trackSeed = seed >>> 0; rng = mulberry(seed); carDeck = makeCarDeck(trackSeed); lastKeptS = -1e9; lastLane = [-1e9, -1e9, -1e9]; lastObsS = -1e9; lastLockerS = -1e9; prevObsTail = []; prevChunkKeptS = -1e9; pts = []; grid = new Map(); rejects = 0; rejectFails = 0; failCases = []; lastLoop = null; joints = []; pendingExit = null; joints = [];
  gen = { pos: new THREE.Vector3(0, 0, 0), yaw: 0, pitch: 0, roll: 0, k: 0, pt: 0, left: 30, kT: 0, pT: 0, kind: 'straight', n: 0 };
}
const lvlOf = () => levelAt(pts.length * DS);
function pickSegment() {
  const r = rng(), g = gen, L = lvlOf(), v = speedAt(pts.length * DS); g.n++;
  const kcap = Math.min(1 / 38, 3 * G * 0.9 / (v * v)); // 3g comfort rule used as a guideline for curvature
  const ks = (lo, hi) => (rng() < .5 ? -1 : 1) * Math.min(kcap, lo + rng() * (hi - lo));
  g.tunnel = false; g.flip = false;
  if (g.n < 3) { g.kind = 'straight'; g.left = 30; g.kT = 0; g.pT = 0; return; }
  const pmax = L === 0 ? .1 : (L === 1 ? .22 : .38);
  if (L >= 3 && g.prevKind === 'straight' && Math.abs(g.pitch) < .012 && r < .22 + (L - 3) * .05) { g.kind = 'loop'; g.R = 34 + rng() * 22; g.left = Math.round(2 * Math.PI * g.R / DS); g.dp = 2 * Math.PI / g.left; g.loopN = g.left; g.lat = (rng() < .5 ? -1 : 1) * .24; g.lat = (rng() < .5 ? -1 : 1) * .24; rng(); /* keeps seed alignment */ g.kT = Math.sign(g.lat) * SGN * .0036; g.pT = 0; g.tunnel = false; g.intense = true; g.after = 22; return; }
  if (g.after > 0) { g.kind = 'straight'; g.left = g.after; g.after = 0; g.kT = 0; g.pT = 0; g.intense = false; g.tunnel = false; return; }
  const pool = ['straight', 'curve', 'curve', 'hill']; if (L >= 1) pool.push('esse', 'ramp'); if (L >= 3) pool.push('sweeper'); if (L >= 4) pool.push('spiral', 'spiral'); if (L === 5) pool.push('sweeper', 'ramp');
  g.kind = pool[(r * pool.length) | 0];
  switch (g.kind) {
    case 'straight': g.left = 16 + (rng() * 12 | 0); g.kT = 0; g.pT = 0; break;
    case 'curve': g.left = 26 + (rng() * 30 | 0); g.kT = ks(.008, .02); g.pT = 0; break;
    case 'hill': g.left = 28 + (rng() * 20 | 0); g.kT = 0; g.pT = (rng() < .5 ? -1 : 1) * (.05 + rng() * pmax * .5); break;
    case 'esse': g.left = 44 + (rng() * 20 | 0); g.kT = ks(.01, .02); g.pT = 0; g.flip = true; break;
    case 'ramp': g.left = 30 + (rng() * 20 | 0); g.kT = 0; g.pT = (rng() < .6 ? 1 : -1) * (.12 + rng() * (pmax - .12)); break;
    case 'sweeper': g.left = 60 + (rng() * 30 | 0); g.kT = ks(.006, .012); g.pT = (rng() < .5 ? -1 : 1) * .06; break;
    case 'spiral': g.left = 70 + (rng() * 40 | 0); g.kT = ks(1 / 60, 1 / 45); g.pT = rng() < .6 ? .1 : -.14; break;
  }
  if (L >= 2 && (g.kind === 'straight' || g.kind === 'curve' || g.kind === 'hill') && rng() < .4) g.tunnel = true;
  if (g.pT) { if (g.pos.y > 120) g.pT = -Math.abs(g.pT); else if (g.pos.y < -20) g.pT = Math.abs(g.pT); }
  g.intense = ['esse', 'ramp', 'sweeper', 'spiral'].includes(g.kind); g.prevKind = g.kind;
}
let grid = new Map(), rejects = 0, rejectFails = 0, failCases = [], lastLoop = null, joints = []; const CELL = 8, MINSEP = 8, CLR = 8, OBS_H = 2.2, VCLR = CLR + OBS_H, SEED_STRIDE = 1000003, MAX_RETRY = 8; /* clearance 8 m (locked) plus obstacle envelope: tallest obstacle 1.8 m (wall) / bar 2.2 m, movers sweep sideways inside the road footprint (< 6 m from the centreline), so the guard keeps 8 m clear of the OBSTACLE TOP = 10.2 m between road centrelines */ let strictGuard = false, lateFallbacks = 0, lastBarS = null; const barLastOfChunk = new Map(); const barLog = []; /* diagnostic for the L3 41 m pair: every bar the pass sees, with its chunk and verdict */
const BANK_MAX = 10.9 * Math.PI / 180;
const gkey = (x, y, z) => x + ',' + y + ',' + z;
function gridAdd(p, i) { const k = gkey(Math.floor(p.x / CELL), Math.floor(p.y / CELL), Math.floor(p.z / CELL)); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(i); }
function stepGen(g, idx) { g.left--;
  if (g.flip && g.left % 20 === 0) g.kT = -g.kT;
  g.k += (g.kT - g.k) * .12; g.pt += (g.pT - g.pt) * .06;
  const inLoop = g.kind === 'loop';
  if (inLoop) { g.pitch += g.dp; if (g.left === 0) { g.pitch = 0; g.prevKind = 'loop'; } } else { g.pitch += (g.pt - g.pitch) * .05; g.pitch = Math.max(-.3, Math.min(.43, g.pitch)); }
  g.yaw += g.k * DS;
  const v = speedAt(idx * DS), target = inLoop ? 0 : -Math.max(-BANK_MAX, Math.min(BANK_MAX, Math.atan(v * v * g.k / G))); /* bank clamp 25 deg -> 10.9 deg (main 3:41): 25 deg on a city road read as a ramp */
  g.roll += (target - g.roll) * .1;
  const f = frameAt(g.pos, g.yaw, g.pitch, g.roll); f.s = idx * DS; f.k = g.k; f.tunnel = g.tunnel; f.kind = g.kind; f.pitch = g.pitch; f.intense = g.intense;
  g.pos.addScaledVector(f.F, DS);
  if (inLoop) { const tt = Math.min(1, Math.max(0, 1 - g.left / g.loopN)), w = 2 * Math.sin(Math.PI * tt) ** 2; /* sin^2 envelope, mean 1: same total drift, zero lateral speed at both ends so the heading is continuous */ g.pos.x += Math.cos(g.yaw) * g.lat * w; g.pos.z += Math.sin(g.yaw) * g.lat * w; } // helical sideways drift so the loop exit clears the entry
  return f;
}
// generator guard: a candidate segment is simulated first and rejected if it comes within MINSEP of any older road (all history except the last 80 m)
function segmentClear(g0) { const sim = { ...g0, pos: g0.pos.clone() }, base = pts.length, n = g0.left, EXT = 40; // EXT: lookahead, the segment must also leave a straight 80 m run-out that stays clear
  for (let i = 0; i < n + EXT; i++) { if (i === n) { sim.kT = 0; sim.pT = 0; } const f = stepGen(sim, base + i); const p = f.p; const cx = Math.floor(p.x / CELL), cy = Math.floor(p.y / CELL), cz = Math.floor(p.z / CELL);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -2; dy <= 2; dy++) for (let dz = -1; dz <= 1; dz++) { const l = grid.get(gkey(cx + dx, cy + dy, cz + dz)); if (l) for (const j of l) if (j < base - 40 && Math.hypot(pts[j].p.x - p.x, pts[j].p.z - p.z) < 6 && Math.abs(pts[j].p.y - p.y) < VCLR) return Math.min(i, n - 1); } }
  return n; }
function pickSafe() { const snap = { ...gen, pos: gen.pos.clone() }; pendingExit = pts.length ? frameAt(gen.pos, gen.yaw, gen.pitch, gen.roll) : null; /* exported exit frame of module N, taken at the hand-over station */
 
  if (pts.length) { const ex = pts[pts.length - 1], en = frameAt(gen.pos, gen.yaw, gen.pitch, gen.roll), A = (u, w) => Math.acos(Math.max(-1, Math.min(1, u.dot(w)))) * 180 / Math.PI; joints.push({ at: pts.length, posMm: ex.p.distanceTo(en.p) * 1000, tanDeg: A(ex.F, en.F), upDeg: A(ex.U, en.U), kind: ex.kind }); } /* module contract (p22): exit frame of N vs entry frame of N+1, from the generator state at the hand-over */ let best = null, bestI = -1;
  for (let t = 0; t < 40; t++) { pickSegment(); if (gen.kind === 'loop') lastLoop = { entry: [+snap.pos.x.toFixed(1), +snap.pos.y.toFixed(1), +snap.pos.z.toFixed(1)], radius: +gen.R.toFixed(1), centerHeightAboveEntry: +gen.R.toFixed(1), entryYawRad: +snap.yaw.toFixed(3), atPoint: pts.length }; const n = gen.left, i = segmentClear(gen); if (i >= n) return; if (i + (gen.kind === 'loop' ? -1000 : 0) > bestI) { // a failed loop/vertical shape is the worst fallback
        bestI = i + (gen.kind === 'loop' ? -1000 : 0); best = { ...gen, pos: gen.pos.clone() }; } rejects++; Object.assign(gen, snap, { pos: snap.pos.clone() }); }
  rejectFails++; if (strictGuard) { const e = new Error('GuardFail'); e.guard = { atPoint: pts.length, segmentStart: [+snap.pos.x.toFixed(1), +snap.pos.y.toFixed(1), +snap.pos.z.toFixed(1)], headingYawRad: +snap.yaw.toFixed(3), previousKind: snap.prevKind || null, lastLoop }; throw e; } lateFallbacks++; if (failCases.length < 20) failCases.push({ atPoint: pts.length, segmentStart: [+snap.pos.x.toFixed(1), +snap.pos.y.toFixed(1), +snap.pos.z.toFixed(1)], headingYawRad: +snap.yaw.toFixed(3), previousKind: snap.prevKind || null, lastLoop, chosenFallbackKind: best.kind });
  Object.assign(gen, best, { pos: best.pos.clone() }); }
function stepTrack() {
  if (gen.left <= 0) pickSafe();
  const hadExit = pendingExit; if (hadExit) { /* exported entry frame of N+1: generator state after the new module is chosen, same station */ const en = frameAt(gen.pos, gen.yaw, gen.pitch, gen.roll), A = (u, w) => Math.acos(Math.max(-1, Math.min(1, u.dot(w)))) * 180 / Math.PI; joints.push({ posMm: hadExit.p.distanceTo(en.p) * 1000, tanDeg: A(hadExit.F, en.F), upDeg: A(hadExit.U, en.U), at: pts.length }); pendingExit = null; }
  const f = stepGen(gen, pts.length); if (hadExit) joints[joints.length - 1].firstSamplePosMm = hadExit.p.distanceTo(f.p) * 1000; pts.push(f); gridAdd(f.p, pts.length - 1);
}
function sample(s) {
  const t = Math.max(0, s) / DS, i = Math.min(pts.length - 2, Math.floor(t)), a = pts[i], b = pts[i + 1], u = t - i;
  const p = a.p.clone().lerp(b.p, u), F = a.F.clone().lerp(b.F, u).normalize(), R = a.R.clone().lerp(b.R, u).normalize(), U = a.U.clone().lerp(b.U, u).normalize();
  return { p, F, R, U, k: a.k };
}

// ---------- chunk meshes
const chunks = []; let builtTo = 0; const world = new THREE.Group(); scene.add(world);
const coinGeo = (() => { const R = .33, T = .07; /* main 12:20: 66 cm across (was 52) - it has to read as a medallion at the rider's distance, not a dot */
  const parts = [new THREE.CylinderGeometry(R, R, T, 18)]; /* main 12:46: the rim torus is gone - it drew the bright ring on the face and cut across the letter */
  /* main 12:33: the two raised rings at .9 R are gone. Each one caught the rim light as a bright band with a dark band beside it,
     so the face read as concentric rings - the donut - no matter what was painted on it. The face is flat now: one gold disc with
     the L painted on it, and only the outer torus for an edge. */
  /* the inner ring at .52 R was half of why the coin read as a donut: a ring floating over a dark cap. The face is a filled
     medallion now (see coinFaceTex), so the ring is gone and the disc carries the L. */
  /* main 12:31: the raised 3D L is gone too. Two gold-metal bars with no environment to reflect render as a dark blob in the
     middle of the face, which is exactly the hole that made the coin a donut. The L is painted on the face now. */
  return mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g)); })();
/* coin face (main 23:42, "give them a visible face"): the cap of the coin carries an emissive L inside a ring, so a coin reads
   as a coin at 30 m instead of a flat gold hexagon. Drawn on the caps' own UV circle, so it needs no extra draw call. */
const coinFaceTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  /* main 12:31: the face read as a donut - a bright ring around a dark middle. The L was drawn 15 px wide on a 128 px texture,
     so at 60 px on screen the letter collapsed into a dot and the disc's only readable feature was its rim. The face is a
     filled gold medallion now, with the L as a bold dark-gold letter across the middle third, so the shape survives at the
     rider's distance. */
  const rg = g.createRadialGradient(52, 46, 6, 64, 64, 64); rg.addColorStop(0, '#ffd76a'); rg.addColorStop(.6, '#f2b53c'); rg.addColorStop(1, '#d99512');
  g.fillStyle = rg; g.beginPath(); g.arc(64, 64, 64, 0, 7); g.fill();
  g.fillStyle = '#2a1a02';   /* main 12:52: the cap UVs rotate the face 90 deg on screen, so the L is drawn rotated back to land upright */
  g.save(); g.translate(64, 64); g.rotate(Math.PI / 2); g.translate(-64, -64);
  g.fillRect(32, 18, 34, 92);
  g.fillRect(32, 78, 70, 32);
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const coinMat = new THREE.MeshStandardMaterial({ color: 0x8a6a20, emissive: 0xffd24a, emissiveMap: coinFaceTex, emissiveIntensity: .8, metalness: .55, roughness: .3 }); /* main 12:36: at 1.3 the face clipped to a white blob through the bloom pass - the coin has to stay gold */ /* 1.7 threw a halo big enough to sit over the rider's head; the coin itself is bigger now (R .26) so it reads without that */ /* one sharp highlight on the rim instead of a flat glowing disc */

/* main 02:31 (owner: «OK, let's see it»): the magnet pull is a real flight, not a vanish. A pulled coin leaves its place,
   travels to the player's chest in 0.15-0.25 s along its own arc (a per-coin lateral bow and its own duration, so a group
   of coins fans instead of sharing one line), and leaves three shrinking beads behind it as a trail. The coin is credited
   when it arrives, not when it is pulled, so the count moves with the thing he sees. Pooled: no allocation per coin. */
const flyPool = [];
function startFlight(e) {
  let f = flyPool.find(x => !x.on);
  if (!f) {
    const m = new THREE.Mesh(coinGeo, coinMat); m.frustumCulled = false; scene.add(m);
    const beads = []; for (let k = 0; k < 3; k++) { const bm = new THREE.Mesh(coinGeo, coinMat.clone()); bm.material.transparent = true; bm.material.opacity = .42 - k * .1; bm.material.depthWrite = false; bm.scale.setScalar(.52 - k * .11); bm.frustumCulled = false; bm.visible = false; scene.add(bm); beads.push(bm); }
    f = { m, beads, hist: [], on: false, t: 0, dur: .2, bow: 0, from: new THREE.Vector3(), lift: 0 };
    flyPool.push(f);
  }
  f.on = true; f.t = 0; f.dur = .15 + Math.random() * .1; f.bow = (Math.random() * 2 - 1) * 1.15; f.lift = .35 + Math.random() * .5;
  f.from.copy(e.m.position); f.hist.length = 0; f.m.visible = true; f.m.scale.setScalar(1); return f;
}
const _fv = new THREE.Vector3(), _ft = new THREE.Vector3(), _fp = new THREE.Vector3(), _fb = new THREE.Vector3();
function updateFlyers(dt) {
  for (const f of flyPool) {
    if (!f.on) continue;
    f.t += dt; const k = Math.min(1, f.t / f.dur), e = k * k * (3 - 2 * k);
    _ft.copy(player.position); _ft.y += 1.32; /* the chest: 1.05 put the convergence on his hip on a 1.62 m rider (main 02:42, measured by the art pass) */
    _fp.copy(f.from).lerp(_ft, e);
    _fb.copy(_ft).sub(f.from); _fb.y = 0; if (_fb.lengthSq() < 1e-4) _fb.set(1, 0, 0); _fb.normalize();
    _fp.x += _fb.z * f.bow * Math.sin(Math.PI * k); _fp.z -= _fb.x * f.bow * Math.sin(Math.PI * k); _fp.y += f.lift * Math.sin(Math.PI * k);
    f.m.position.copy(_fp); f.m.rotation.y += dt * 14;
    f.hist.unshift(_fp.clone()); if (f.hist.length > 11) f.hist.pop();
    for (let i = 0; i < 3; i++) { const b = f.beads[i], h = f.hist[2 + i * 3]; if (h) { b.visible = true; b.position.copy(h); b.material.opacity = (.34 - i * .09) * (1 - k * .5); } else b.visible = false; } /* beads 3 frames apart: at 29 m/s a bead per frame is 0.5 m apart and a 0.52 m coin draws through the last one (main 02:42) */
    if (k >= 1) { f.on = false; f.m.visible = false; for (const b of f.beads) b.visible = false; S.coins++; Audio.coin(); }
  }
}
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
/* coin reflection (main 23:29): a soft gold streak on the asphalt under each coin, so a line of coins lights the road under
   itself. Instanced per chunk, scaled to zero the moment the coin is collected. */
const streakGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const streakTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 1, 32, 32, 31); gr.addColorStop(0, 'rgba(255,216,120,.62)'); gr.addColorStop(.35, 'rgba(255,168,40,.20)'); gr.addColorStop(1, 'rgba(180,90,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const streakMat = new THREE.MeshBasicMaterial({ map: streakTex, transparent: true, opacity: 0.10, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); /* owner 02:03 «قللي انعكاس الاضاء علي الطرق ل 10% من قيمته الحاليه»: the coin reflection smear goes to a tenth of its value - it had no explicit opacity, so the live value was 1.0 and it is now 0.10 */
let entities = [], lastPU = -999, collected = null;
const _spk = new THREE.Vector3(), _ss = new THREE.Vector3(.10, 1, .62), _ss2 = new THREE.Vector3(), _sk = new THREE.Vector3(); /* main 01:14: at .22 x 1.15 the coin reflections were big round pools that read as dark ellipses on the black road. Narrow and shorter, they are smears under the coin like the concept. */
/* coin proximity scale (main 00:05): the coins right in front of the camera were huge overlapping rings at the player's feet.
   A coin shrinks over the last few metres so it is never bigger than about a third of the rider's height on screen. */
function coinScale(e) { const dz = e.s - S.s; if (dz > 5) return 1; if (dz < -1.5) return 0; return Math.max(.12, Math.min(1, (dz + 1.5) / 6.5)); }
const _cX = new THREE.Vector3(), _cY = new THREE.Vector3(), _cZ = new THREE.Vector3(), _cM = new THREE.Matrix4();
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s1 = new THREE.Vector3(1, 1, 1), _s0 = new THREE.Vector3(0, 0, 0), _ay = new THREE.Vector3(0, 1, 0);
const hazMats = {}, obsPool = [], gantPool = [[], [], []];
const obsInUse = new Set();
function putObs(m) { if (!obsInUse.delete(m)) { gateStats.poolDup = (gateStats.poolDup || 0) + 1; return; } obsPool.push(m); }
function getObs(mat) { let m = obsPool.pop(); if (m && obsInUse.has(m)) { gateStats.poolDup = (gateStats.poolDup || 0) + 1; m = null; } /* the same mesh must never be handed to two obstacles */
  if (!m) m = new THREE.Mesh(boxGeo, mat); obsInUse.add(m); m.userData.pool = 1; m.material = mat; m.visible = true; m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); return m; }
function release(c) { for (const e of c.ents) if (e.m && e.m.userData.pool) { e.m.parent && e.m.parent.remove(e.m); for (const ch of [...e.m.children]) e.m.remove(ch); putObs(e.m); } if (c.gants) for (const g of c.gants) { g.parent && g.parent.remove(g); gantPool[g.userData.vr].push(g); } c.ents = []; c.gants = null; }
function makeGantry(vr) { geoCreated++; gs('gantry' + vr); const G = new THREE.Group(); G.userData.vr = vr; const ht = vr === 2 ? 15 : 13;
  /* one merged mesh per material per prefab: a gantry used to be 7-10 draw calls because bake() only merges direct children
     of the chunk group, so every pooled gantry slipped past it and pushed LOW L4 over the 150 draw-call gate */
  const bucket = new Map(), _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  const add = (m, sx, sy, sz, x, y, z) => { let a = bucket.get(m); if (!a) bucket.set(m, a = []); const g = boxGeo.clone(); _m4.compose(_p.set(x, y, z), _q.identity(), _s.set(sx, sy, sz)); g.applyMatrix4(_m4); a.push(g); };
  for (const sd of [-1, 1]) add(steel, .35, ht, .35, sd * (HALF + .6), ht / 2, 0);
  add(steel, HALF * 2 + 2, .22, .22, 0, ht, 0);
  const sign = (w, hh, x, up) => { const pgm = new THREE.PlaneGeometry(w, hh); pgm.userData.shared = 1; const sg = new THREE.Mesh(pgm, lockerMat); sg.position.set(x, up, .05); G.add(sg); for (const k of [-.35, .35]) add(steel, .08, ht - up - hh / 2, .08, x + k * w, up + hh / 2 + (ht - up - hh / 2) / 2, 0); };
  if (vr === 0) sign(7.6, 2.4, 0, ht - 2.4); else if (vr === 1) sign(5.2, 1.65, 0, ht - 1.7); else sign(9, 2.8, 0, ht - 2.8);
  add(vr === 1 ? blueMat : orangeMat, HALF * 2, .12, .12, 0, ht - .3, -.4);
  for (const [m, gs2] of bucket) { const merged = mergeGeometries(gs2, false); gs2.forEach(g => g.dispose()); if (merged) { merged.userData.shared = 1; G.add(new THREE.Mesh(merged, m)); } }
  return G; }

const _bv = new THREE.Vector3(), _bn = new THREE.Vector3(), _nm = new THREE.Matrix3();
function bakeGeo(mat, need) { // pooled merged geometry with grow-only capacity (vertices); drawRange limits what is drawn
  const key = 'bake' + mat.uuid, l = geoPool.get(key); let g = l && l.length ? l.pop() : null;
  if (!g || g.userData.cap < need) { geoCreated++; const cap = Math.ceil(need * 1.5 / 1024) * 1024; if (!g) { g = new THREE.BufferGeometry(); g.userData.pooled = key; }
    for (const [nm, sz] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(nm, new THREE.BufferAttribute(new Float32Array(cap * sz), sz)); g.userData.cap = cap; g.boundingSphere = new THREE.Sphere(); }
  return g; }
function bake(grp, pg) { // static batching: all static meshes of a chunk merged per material (hundreds of draw calls -> a handful), written into pooled buffers, no intermediate geometry
  const buckets = new Map(); grp.updateMatrixWorld(true); const out = [];
  /* 2026-12-08: a mesh whose colour lives in per-vertex colour (the wet-road smears) is NOT baked. bakeGeo only carries position/normal/uv, so baking it silently dropped the colour attribute and the mesh drew black - which is why every wet reflection on the road has been invisible. Those meshes stay in the chunk group as their own draw call (one per chunk). */
  for (const m of [...grp.children]) { if (!m.isMesh || m.isInstancedMesh || (m.material && m.material.vertexColors)) continue; /* 2026-12-08: InstancedMesh is isMesh, so bake() was eating the coin instanced meshes - every coin in the game was placed, counted, collected and never drawn. */ grp.remove(m); m.updateMatrix(); let arr = buckets.get(m.material); if (!arr) buckets.set(m.material, arr = []); arr.push(m); }
  for (const [mat, ms] of buckets) { let need = 0; for (const m of ms) need += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count;
    const g = bakeGeo(mat, need), P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array; let o = 0, x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (const m of ms) { const geo = m.geometry, pa = geo.attributes.position, na = geo.attributes.normal, ua = geo.attributes.uv, ix = geo.index, cnt = ix ? ix.count : pa.count; _nm.getNormalMatrix(m.matrix);
      for (let t = 0; t < cnt; t++) { const v = ix ? ix.getX(t) : t; _bv.fromBufferAttribute(pa, v).applyMatrix4(m.matrix); P[o * 3] = _bv.x; P[o * 3 + 1] = _bv.y; P[o * 3 + 2] = _bv.z;
        if (_bv.x < x0) x0 = _bv.x; if (_bv.x > x1) x1 = _bv.x; if (_bv.y < y0) y0 = _bv.y; if (_bv.y > y1) y1 = _bv.y; if (_bv.z < z0) z0 = _bv.z; if (_bv.z > z1) z1 = _bv.z;
        if (na) { _bn.fromBufferAttribute(na, v).applyMatrix3(_nm).normalize(); N[o * 3] = _bn.x; N[o * 3 + 1] = _bn.y; N[o * 3 + 2] = _bn.z; } else { N[o * 3] = 0; N[o * 3 + 1] = 1; N[o * 3 + 2] = 0; }
        if (ua) { U[o * 2] = ua.getX(v); U[o * 2 + 1] = ua.getY(v); } else { U[o * 2] = 0; U[o * 2 + 1] = 0; } o++; } }
    for (const nm of ['position', 'normal', 'uv']) g.attributes[nm].needsUpdate = true; g.setDrawRange(0, o);
    const bs = g.boundingSphere; bs.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); bs.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2;
    const mesh = new THREE.Mesh(g, mat); grp.add(mesh); out.push(g); }
  for (const g of pg) poolPut(g); pg.length = 0; // per-element source geometries are recycled at once
  return out; }
const puCache = {}; // power-up meshes share geometry and materials per kind (no allocation per spawn)
function makePU(k) { let c = puCache[k]; if (!c) { const col = PowerUpColors[k]; c = puCache[k] = { mat: new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.6, transparent: true, opacity: .9 }), geo: { shield: new THREE.IcosahedronGeometry(.5, 1), magnet: (() => { const gg = new THREE.Group(); const arc = new THREE.TorusGeometry(.34, .13, 10, 22, Math.PI * 1.55); arc.rotateZ(Math.PI * .725); gg.add(new THREE.Mesh(arc)); for (const sd of [-1, 1]) { const tip = new THREE.Mesh(new THREE.BoxGeometry(.26, .16, .26)); tip.position.set(sd * .34, -.30, 0); gg.add(tip); } return gg; })(), speed: new THREE.ConeGeometry(.4, .9, 4), boost: new THREE.OctahedronGeometry(.55) }[k], hgeo: new THREE.SphereGeometry(.85, 16, 12), hmat: new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .18, depthWrite: false }) }; c.geo.userData.shared = 1; c.hgeo.userData.shared = 1;
    /* main 13:19 (owner: a red loop floating beside the player, read as a lasso): the magnet was a full torus at emissive 1.6 with a 0.85 halo sphere, so it clipped to a glowing ring that said nothing about a magnet. It is a horseshoe now, under the bloom gate, and the halo is nearly gone. */
    c.mat.emissiveIntensity = .5; c.hmat.opacity = 0; } /* main 13:21: every pickup sits under the bloom gate at .5, so none of them clips to white or throws a halo */ const g = new THREE.Group();
  if (c.geo.isGroup) { const inner = new THREE.Group(); c.geo.traverse(o => { if (o.isMesh) { const m2 = new THREE.Mesh(o.geometry, c.mat); m2.position.copy(o.position); m2.rotation.copy(o.rotation); inner.add(m2); } }); g.add(inner); } else g.add(new THREE.Mesh(c.geo, c.mat));
  /* main 13:21: the halo sphere is gone for every pickup - a translucent ball around a shape is what made the magnet read as a lasso, and the shield was a ball inside a ball. */ return g; }
const rowPos = (s, x, up = 0) => { const f = sample(s); return { f, p: f.p.clone().addScaledVector(f.R, x).addScaledVector(f.U, up) }; };
function orient(obj, f) { const m = new THREE.Matrix4().makeBasis(f.R, f.U, f.F.clone().negate()); obj.quaternion.setFromRotationMatrix(m); }

const gateStats = { checked: 0, removed: 0, removedLog: [] };
const _se = new THREE.Vector3(), _st = new THREE.Vector3(), _sd = new THREE.Vector3(), _sp = new THREE.Vector3(), _sq = new THREE.Vector3();
function sightOK(e) { const x = e.type === 'mover' ? -LANE * .5 : e.type === 'bar' ? 0 : e.lane * LANE, top = e.type === 'bar' ? 2.0 : (e.h || 1);
  const D = speedAt(e.s) * 1.2 + 1.5, sc = Math.max(0, e.s - D - 7.5); if (e.s - D - 7.5 < 0 || Math.floor(e.s / DS) + 1 >= pts.length) return true; /* before the start of the track the camera cannot be further back */
  const fe = sample(sc), ft = sample(e.s); _se.copy(fe.p).addScaledVector(fe.R, x * .75).addScaledVector(fe.U, 3.2); _st.copy(ft.p).addScaledVector(ft.R, x).addScaledVector(ft.U, top); _sd.copy(_st).sub(_se); const len2 = _sd.lengthSq();
  for (let j = Math.floor(sc / DS); j <= Math.floor(e.s / DS); j++) { const a = pts[j]; _sp.copy(a.p).addScaledVector(a.R, x); const t = _sq.copy(_sp).sub(_se).dot(_sd) / len2; if (t < .03 || t > .97) continue; _sq.copy(_se).addScaledVector(_sd, t).sub(_sp); if (_sq.dot(a.U) < .05) return false; }
  return true; }
// ---------- level-specific street props: every level gets only what would really stand there (bridge: railings, lamp
// posts, signage. street/market: a few stalls, crates, awnings. tunnel: nothing but steel). One merged mesh per material
// per chunk, so the cost is at most 4 draw calls on a chunk that has props and 0 on one that does not.
/* obstacle contact discs: same treatment as the rider's shadow below (radial gradient, soft rim), because a pure black
   disc at 0.8 on dark asphalt reads as a hole in the road, not a shadow. Own 256 px texture rather than riderShadowTex:
   these discs scale per instance up to ~1.9 m across and a 128 px gradient bands at that size. */
const contactTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 6, 128, 128, 128); g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(.4, 'rgba(0,0,0,0.55)'); g.addColorStop(.75, 'rgba(0,0,0,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
const contactMat = new THREE.MeshBasicMaterial({ map: contactTex, color: 0x000000, transparent: true, opacity: .35, depthWrite: false }); /* contact shadows */
/* rider shadow: the board's own shadow, not the body's. 1.0 x 1.5 m, 0.35 opacity, soft edge from a radial gradient so it
   reads as a shadow rather than a hole in the asphalt. */
const riderShadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(.35, 'rgba(0,0,0,0.55)'); g.addColorStop(.7, 'rgba(0,0,0,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); /* soft edge: a hard disc reads as a puddle */
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const riderShadowMat = new THREE.MeshBasicMaterial({ map: riderShadowTex, color: 0x000000, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }); /* main 5:54: the disc read as a render fault, not a shadow */
/* red pool (main 23:29): halve the radius, deepen to true red, cut the opacity, stretch it into a streak that runs back
   toward the camera. The old one was a 3.2 m disc at .6 opacity with a pink centre - it read as a magenta ellipse, not as
   the rider's own light on wet asphalt. Narrow across the road, long along it, and the centre is red rather than pink. */
const redPoolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62); gr.addColorStop(0, 'rgba(255,38,12,.92)'); gr.addColorStop(.32, 'rgba(206,10,4,.34)'); gr.addColorStop(.7, 'rgba(140,0,0,.10)'); gr.addColorStop(1, 'rgba(90,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const redPool = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: redPoolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .82 }));
redPool.frustumCulled = false; redPool.renderOrder = 3; redPool.visible = false; /* main 01:13 (owner: «شيلي النور الاحمر من تحته»): the red pool under the player is gone; the rim on the body stays */ scene.add(redPool);
/* wet sheen (main 23:29, "the road still is not wet"): the asphalt mirrors the bright band low on the horizon, so the road
   carries a soft cyan-blue wash that is faint under the feet and strongest toward the skyline. It is additive and laid on the
   road plane, so it moves and banks with the track like the asphalt does. */
const sheenTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gv = g.createLinearGradient(0, 128, 0, 0); gv.addColorStop(0, 'rgba(70,200,255,0)'); gv.addColorStop(.10, 'rgba(70,200,255,.052)'); gv.addColorStop(.55, 'rgba(70,200,255,.075)'); gv.addColorStop(.9, 'rgba(70,200,255,.08)'); gv.addColorStop(1, 'rgba(70,200,255,0)'); /* zero at both ends: a non-zero edge drew a visible seam across the road */
  g.fillStyle = gv; g.fillRect(0, 0, 128, 128);
  const gh = g.createLinearGradient(0, 0, 128, 0); gh.addColorStop(0, 'rgba(0,0,0,0)'); gh.addColorStop(.5, 'rgba(0,0,0,1)'); gh.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = gh; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const wetSheen = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 80).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: sheenTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
/* main 23:42: the sheen is GONE. Mirroring the horizon band turned the whole surface cyan; the road is black and every
   bit of light on it comes from a discrete source. Kept in the file, never added to the scene, so the log can name what
   was removed and why. */ wetSheen.visible = false; const _smM = new THREE.Matrix4();
/* guiding arrows (owner: «ف اول مرحله لازم اسهم ارشاديه»): for the first 1,000 m of level 1, three cyan chevrons sit on the
   deck in the lane that is actually free and point at the gap, so they lead the rider instead of decorating the road. They are
   driven from the nearest obstacle ahead, so they always agree with the road; past 1,000 m nothing is drawn. */
const arrowTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.clearRect(0, 0, 64, 64); g.strokeStyle = '#0f5f6b'; g.lineWidth = 10; g.lineCap = 'butt'; g.lineJoin = 'miter';
  /* main 06:50: flat-on-road chevrons keep getting bloomed into bars. Standing the chevron up, tilted back toward the camera, is the only version that reads as an arrow from the chase camera. */
  g.beginPath(); g.moveTo(5, 56); g.lineTo(32, 18); g.lineTo(59, 56); g.stroke();
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t; })();
const arrowMat = new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, opacity: 1, alphaTest: .3, depthWrite: false, toneMapped: false, fog: false }); /* normal blending, not additive: additive on a teal deck washed the cyan to white dashes */
const ARROW_TILT = 0.85;
const guideArrows = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), arrowMat); m.visible = false; m.renderOrder = 3; m.frustumCulled = false; scene.add(m); guideArrows.push(m); }
const riderShadow = new THREE.Mesh(new THREE.PlaneGeometry(.56, .78).rotateX(-Math.PI / 2), riderShadowMat); riderShadow.frustumCulled = false; riderShadow.renderOrder = 4; riderShadow.visible = false;
/* owner 01:48 «لازم تشيلي اي ظل من اللعبه لانها بقت نيون»: the game is neon now, so it casts no shadow. The rider's dark
   ellipse is not added to the scene at all. The object is kept only so the probe hooks that reference it still resolve. */
const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a4a2a, roughness: .92 });
const clothMat = new THREE.MeshStandardMaterial({ color: 0xb4400e, roughness: .95, side: THREE.DoubleSide });
const propMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: .05 });
const _pm4 = new THREE.Matrix4(), _pe = new THREE.Euler();
const propBox = (list, px, py, pz, sx, sy, sz, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(sx, sy, sz); _pe.set(0, ry, rz); _pm4.makeRotationFromEuler(_pe); _pm4.setPosition(px, py, pz); g.applyMatrix4(_pm4); list.push(g); };
function addLevelProps(grp, ci, i0, rng) {
  const lv = levelAt(i0 * DS);
  const spots = PROFILE === 'LOW' ? 4 : 7;
  const wood = [], cloth = [], cream = [], dark = [], glow = [], post = [];
  /* roadside kit: small builders so every level can dress its own edge without new geometry code. Everything lands in the
     five palette buckets, and the whole chunk is still merged into two draw calls at the end. */
  const car = (c, f, sd, dx, body, ry) => { const bx = c.x + f.F.x * dx, bz = c.z + f.F.z * dx, y = c.y;
    propBox(body, bx, y + .62, bz, 1.85, .85, 4.3, ry); propBox(body, bx, y + 1.22, bz, 1.7, .5, 2.3, ry);
    for (const [ox, oz] of [[-.82, 1.35], [.82, 1.35], [-.82, -1.35], [.82, -1.35]]) propBox(dark, bx + f.R.x * ox + f.F.x * oz, y + .3, bz + f.R.z * ox + f.F.z * oz, .22, .6, .62, ry);
    propBox(glow, bx + f.F.x * 2.1, y + .68, bz + f.F.z * 2.1, 1.5, .16, .1, ry); };
  const lamp = (c, f, dx, h = 5.2) => { propBox(dark, c.x + f.F.x * dx, c.y + h / 2, c.z + f.F.z * dx, .16, h, .16);
    propBox(dark, c.x + f.F.x * dx, c.y + h, c.z + f.F.z * dx, .9, .1, .16); propBox(glow, c.x + f.F.x * dx, c.y + h - .12, c.z + f.F.z * dx, .5, .14, .3); };
  const stall = (c, f, dx, ry) => { const bx = c.x + f.F.x * dx, bz = c.z + f.F.z * dx, y = c.y;
    propBox(wood, bx, y + .55, bz, 2.6, .12, 1.2, ry); for (const [ox, oz] of [[-1.2, .5], [1.2, .5], [-1.2, -.5], [1.2, -.5]]) propBox(dark, bx + f.R.x * ox + f.F.x * oz, y + .28, bz + f.R.z * ox + f.F.z * oz, .09, .56, .09);
    propBox(cloth, bx, y + 2.05, bz, 3.0, .1, 1.8, ry); propBox(cloth, bx, y + 1.5, bz - 0, 3.0, .08, .1, ry);
    propBox(dark, bx + f.F.x * 1.25, y + 1.1, bz + f.F.z * 1.25, .07, 1.9, .07); propBox(dark, bx - f.F.x * 1.25, y + 1.1, bz - f.F.z * 1.25, .07, 1.9, .07);
    propBox(wood, bx + f.F.x * .4, y + .72, bz + f.F.z * .4, .7, .3, .5, ry * .4); };
  const barrier = (c, f, dx, n = 4) => { for (let k = 0; k < n; k++) { const bx = c.x + f.F.x * (dx + k * 1.9), bz = c.z + f.F.z * (dx + k * 1.9);
      propBox(cream, bx, c.y + .55, bz, .16, 1.05, 1.5); propBox(cloth, bx, c.y + .82, bz, .18, .16, 1.4); } };
  for (let q = 0; q < spots; q++) {
    const f = pts[i0 + ((rng() * CHUNK) | 0)]; if (!f || f.kind === 'loop') continue;
    const sd = rng() < .5 ? -1 : 1, off = HALF + 1.6 + rng() * 3.2;
    const c = f.p.clone().addScaledVector(f.R, sd * off); const ry = Math.atan2(f.F.x, f.F.z);
    const roll = rng();
    if (lv === 0) {
      /* city street: parked cars nose-to-tail, market stalls, lamp posts, barriers where the kerb breaks */
      if (roll < .42) car(c, f, sd, 0, roll < .2 ? cream : wood, ry);
      else if (roll < .72) stall(c, f, 0, ry);
      else if (roll < .88) lamp(c, f, 0, 5.4);
      else barrier(c, f, 0, 4);
      if (rng() < .5) car(c, f, sd, 5.2, wood, ry);
      if (rng() < .4) lamp(c, f, 9, 5.4);
    } else if (lv === 1) {
      /* bridge: continuous railing, tall cable masts, road-sign boards, one maintenance van */
      for (let k = -3; k <= 3; k++) { propBox(dark, c.x + f.F.x * k * 2.2, c.y + .62, c.z + f.F.z * k * 2.2, .12, 1.05, .12); }
      propBox(dark, c.x, c.y + 1.12, c.z, .1, .1, 15.4, ry); propBox(dark, c.x, c.y + .62, c.z, .08, .08, 15.4, ry);
      if (roll < .5) { propBox(dark, c.x + f.F.x * 4, c.y + 3.4, c.z + f.F.z * 4, .18, 6.8, .18); propBox(glow, c.x + f.F.x * 4, c.y + 6.9, c.z + f.F.z * 4, .55, .18, .55); }
      else if (roll < .8) { propBox(cream, c.x, c.y + 2.3, c.z, 2.4, .95, .12, ry); propBox(dark, c.x - 1.1, c.y + 1.15, c.z, .12, 2.3, .12); propBox(dark, c.x + 1.1, c.y + 1.15, c.z, .12, 2.3, .12); }
      else car(c, f, sd, 0, cream, ry);
    } else if (lv === 2) {
      /* loop zone: tall signage, chevron boards, light poles */
      if (roll < .45) { propBox(dark, c.x, c.y + 3.6, c.z, .22, 7.2, .22); propBox(cream, c.x, c.y + 7.3, c.z, 2.6, 1.3, .14, ry); }
      else if (roll < .75) { propBox(cloth, c.x, c.y + 1.1, c.z, .16, 2.2, 1.1); propBox(cream, c.x, c.y + 1.5, c.z, .2, .3, .8); }
      else lamp(c, f, 0, 6.2);
      barrier(c, f, 3.4, 3);
    } else if (lv === 3) {
      /* tunnel: pipe runs on the wall, hazard plates, wall lamps */
      propBox(dark, c.x, c.y + 2.6, c.z, .34, .34, 12.0, ry); propBox(dark, c.x, c.y + 3.1, c.z, .26, .26, 12.0, ry);
      propBox(cloth, c.x, c.y + 1.5, c.z, .1, .9, 3.0, ry);
      for (let k = 0; k < 3; k++) propBox(glow, c.x + f.F.x * (k * 3.6 - 3.6), c.y + 3.9, c.z + f.F.z * (k * 3.6 - 3.6), .3, .5, .3);
      if (roll < .4) barrier(c, f, 0, 4);
    } else if (lv === 4) {
      /* tower deck: containers, gantries of cable, floodlights */
      if (roll < .5) { propBox(wood, c.x, c.y + 1.3, c.z, 2.4, 2.6, 6.0, ry); propBox(dark, c.x, c.y + 2.65, c.z, 2.5, .12, 6.1, ry); }
      else { propBox(dark, c.x, c.y + 3.2, c.z, .2, 6.4, .2); propBox(glow, c.x, c.y + 6.5, c.z, .7, .2, .7); }
      for (let k = -3; k <= 3; k++) propBox(dark, c.x + f.F.x * k * 2.2, c.y + .62, c.z + f.F.z * k * 2.2, .12, 1.05, .12);
    } else {
      /* the final run: heavy industry, tanks and floodlights, nothing soft */
      if (roll < .5) { propBox(dark, c.x, c.y + 2.2, c.z, 3.2, 4.4, 3.2, ry); propBox(glow, c.x, c.y + 4.5, c.z, 3.3, .18, 3.3, ry); }
      else { propBox(dark, c.x, c.y + 4.0, c.z, .26, 8.0, .26); propBox(glow, c.x, c.y + 8.1, c.z, .8, .24, .8); }
      car(c, f, sd, 4.0, dark, ry);
    }
  }
  /* edge rhythm (main 3:20): a reflector post every 15 m on both kerbs, so the road edges stream past instead of reading as a still
     frame. 15 m sits inside the 12-18 m the review asked for, and it costs two boxes per post in the merged prop mesh. */
  for (let m = 0; m < CHUNK * DS; m += 15) { const f = pts[i0 + Math.round(m / DS)]; if (!f || f.kind === 'loop') continue;
    for (const sd of [-1, 1]) { const px = f.p.x + f.R.x * sd * (HALF + .55), pz = f.p.z + f.R.z * sd * (HALF + .55);
      propBox(dark, px, f.p.y + .5, pz, .09, 1.0, .09); propBox(post, px, f.p.y + .96, pz, .17, .12, .17); } }
  /* one merged mesh for every flat-coloured prop in the chunk (vertex colours keep the palette) plus one for the glowing
     lamp heads: 2 draw calls per dressed chunk instead of 5 */
  const tint = (g, col) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(col); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const body = [...wood.map(g => tint(g, 0x7a4a2a)), ...cloth.map(g => tint(g, 0xb4400e)), ...cream.map(g => tint(g, 0xe8e2d6)), ...dark.map(g => tint(g, 0x1b1a22))];
  if (body.length) { const m = new THREE.Mesh(mergeGeometries(body), propMat); grp.add(m); body.forEach(g => g.dispose()); }
  if (glow.length) { const m = new THREE.Mesh(mergeGeometries(glow), orangeMat); grp.add(m); glow.forEach(g => g.dispose()); }
  if (post.length) { const m = new THREE.Mesh(mergeGeometries(post), postMat); grp.add(m); post.forEach(g => g.dispose()); }
}
/* six obstacle silhouettes (heights from the spec: sign 1.35, pillar 1.45, block 1.30, crate 1.15, cone 1.02, barrel 1.00). Shared geometry and materials, no per-instance allocation of either. */
const OB = (() => { const mk = (c, e = .42) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .2, emissive: c, emissiveIntensity: e }); /* obstacles are backlit by the sunset, so their camera-facing side is in shade: emissive keeps the colour readable */
  const g = { pole: new THREE.CylinderGeometry(.05, .06, 1, 8), panel: new THREE.BoxGeometry(1, 1, 1), barrel: new THREE.CylinderGeometry(.42, .42, 1, 14), cone: new THREE.ConeGeometry(.3, 1.02, 10), base: new THREE.BoxGeometry(.6, .06, .6), wheel: new THREE.CylinderGeometry(.34, .34, .24, 12).rotateZ(Math.PI / 2), carPool: new THREE.PlaneGeometry(1.9, 2.6).rotateX(-Math.PI / 2) };
  for (const k in g) g[k].userData.shared = 1;
  const m = { yellow: mk(0x9fe8ff), red: mk(0xff3a2a), blue: mk(0x2a8fff), wood: mk(0xb4793a, .12), concrete: mk(0x8d8f98, .1), orange: mk(0xff7a1f), steel: mk(0x4a4f5c, .05), white: mk(0xf2f2f2, .3), green: mk(0x1f8a4c, .2), hz: new THREE.MeshStandardMaterial({ map: hazard, color: 0x9fe8ff, roughness: .5, metalness: .2, emissive: 0x2a8fff, emissiveIntensity: .35 }), refl: new THREE.MeshBasicMaterial({ color: 0xfff2c8 }), lamp: new THREE.MeshBasicMaterial({ color: 0xff2a2a }),
    /* neon car parts (Hany 21:14, repeated to main: obstacles must be real cars with an outline, tyres and lights) */
    carBody: new THREE.MeshStandardMaterial({ color: 0x090c12, roughness: .58, metalness: .25 }), /* main 13:00: .55 metal at .35 roughness under the level's hemi light turned the body pale mint, so the car had no dark core for the outline to sit against */
    glass: new THREE.MeshBasicMaterial({ color: 0x070a10 }), /* main 13:06: a standard material at roughness .3 gave the side window a broad white specular that read as a pale panel; flat dark glass keeps the cabin dark and lets the tube outline do the work */
    tyre: new THREE.MeshStandardMaterial({ color: 0x0a0b0e, roughness: .85, metalness: .1 }),
    rim: new THREE.MeshBasicMaterial({ color: 0x6fb8cf, toneMapped: false }),
    neonC: (() => { const mm = new THREE.MeshBasicMaterial({ toneMapped: false }); mm.color.setRGB(.02, .52, .70); return mm; })(), /* main 13:00: off the tone map, so the tube stays the cyan it is set to instead of being pulled to white */
    neonV: (() => { const mm = new THREE.MeshBasicMaterial({ toneMapped: false }); mm.color.setRGB(.42, .17, .70); return mm; })(), /* main 13:33 (car agent found it): the violet tube had blue at .95, above the .78 bloom gate, so it clipped and its halo filled the body - the same defect the other tubes had. */
    tail: (() => { const mm = new THREE.MeshBasicMaterial({ toneMapped: false }); mm.color.setRGB(.78, .05, .03); return mm; })(), /* main 13:00: the tone map was turning the rear bars salmon; off it they are red */ /* main 12:59: the rear bars sit at the top of the range so they still read red after the tone map */
    neonR: (() => { const mm = new THREE.MeshBasicMaterial({ toneMapped: false }); mm.color.setRGB(.70, .07, .045); return mm; })(), /* main 02:26: the red twin of every car - red is the only lethal variant */ /* main 12:59: 80% with the cyan, so the lethal outline keeps its rank */
    carPool: new THREE.MeshBasicMaterial({ map: redPoolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .8 }) }; /* main 12:59: .55 was a faint wash on the deck, .8 is a smear under the tail lights */
  for (const k in m) m[k].userData.shared = 1;
  const part = (geo, mat, sx, sy, sz, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.scale.set(sx, sy, sz); o.position.set(x, y, z); return o; };
  /* one car builder (Hany 21:14, repeated: the obstacles are cars). Every obstacle type is a variation of it: a dark body,
     a neon tube around the silhouette, four tyres with rim caps, tail lights facing the player and a pool on the road. */
  const carBuild = (G, o) => { const L = o.len, W = o.w, BH = o.bh, CH = o.ch, out = o.red ? m.neonR : (o.out || m.neonC);
    G.add(part(g.panel, m.carBody, W, BH, L, 0, o.y0 + BH / 2, 0));
    G.add(part(g.panel, m.carBody, W * .84, CH, L * .5, 0, o.y0 + BH + CH / 2, -L * .07));
    G.add(part(g.panel, m.glass, W * .85, CH * .62, L * .48, 0, o.y0 + BH + CH * .52, -L * .07));
    G.add(part(g.panel, out, .05, .05, L + .02, -W / 2 - .02, o.y0 + BH + .01, 0)); /* main 00:05: the roof was a flat violet slab - two thin tubes along the roof edges read as neon instead */
    G.add(part(g.panel, out, .05, .05, L + .02, W / 2 + .02, o.y0 + BH + .01, 0));
    G.add(part(g.panel, out, .05, BH * .6, L + .02, -W / 2 - .02, o.y0 + BH * .5, 0));
    G.add(part(g.panel, out, .05, BH * .6, L + .02, W / 2 + .02, o.y0 + BH * .5, 0));
    G.add(part(g.panel, out, W + .04, .05, .06, 0, o.y0 + BH * .22, -L / 2 - .01));
    G.add(part(g.panel, m.tail, W * .22, .16, .07, -W * .32, o.y0 + BH * .72, L / 2 + .02));
    G.add(part(g.panel, m.tail, W * .22, .16, .07, W * .32, o.y0 + BH * .72, L / 2 + .02));
    G.add(part(g.panel, out, W * .78, .05, .07, 0, o.y0 + BH * .30, L / 2 + .02));
    for (const wx of [-W / 2 - .02, W / 2 + .02]) for (const wz of [-L * .32, L * .32]) { const w = new THREE.Mesh(g.wheel, m.tyre); w.position.set(wx, .34, wz); G.add(w);
      const cap = new THREE.Mesh(g.panel, m.rim); cap.scale.set(.06, .2, .2); cap.position.set(wx > 0 ? wx + .12 : wx - .12, .34, wz); G.add(cap); }
    const pool = new THREE.Mesh(g.carPool, m.carPool); pool.position.set(0, .04, L / 2 + 1.0); G.add(pool); };
  return { make(v, red) { const G = new THREE.Group(); let h = 1.3, d = 1.2; G.userData.lethal = !!red;
    switch (v) {
      case 1: /* overhead gate sign: two tall posts and a green panel 1.2 m above the road. Standing or jumping hits it, SLIDING passes under it (userData.high drives the collision) */ h = 2.0; d = .6; G.userData.high = 1; G.add(part(g.pole, m.steel, 1.6, 2.0, 1.6, -1.05, 1.0, 0), part(g.pole, m.steel, 1.6, 2.0, 1.6, 1.05, 1.0, 0), part(g.panel, m.white, 2.5, .8, .08, 0, 1.6, 0), part(g.panel, m.green, 2.36, .66, .1, 0, 1.6, 0), part(g.panel, m.orange, 2.5, .1, .1, 0, 1.17, 0), part(g.panel, m.white, 1.4, .1, .11, 0, 1.68, 0), part(g.panel, m.white, .9, .08, .11, 0, 1.5, 0)); break;
      case 2: /* van: tall and narrow, cyan outline */ h = 1.45; d = .9; carBuild(G, { len: 2.2, w: 1.15, bh: .82, ch: .5, y0: .22 , red }); break;
      case 3: /* low sports car: violet outline, longer and lower */ h = 1.15; d = 1.4; carBuild(G, { len: 3.4, w: 1.95, bh: .44, ch: .34, y0: .18, out: m.neonV , red }); break;
      case 4: /* taxi: gold-outlined car, low and wide */ h = 1.02; d = 1.3; carBuild(G, { len: 3.0, w: 1.85, bh: .40, ch: .32, y0: .16, out: m.hz , red }); break;
      case 5: /* two parked cars nose to tail, cyan outline */ h = 1.0; d = 1.2; carBuild(G, { len: 2.6, w: 1.6, bh: .40, ch: .3, y0: .14 , red }); break;
      default: { /* NEON CAR (Hany 21:14 and repeated: obstacles must be real cars, never blocks). Dark body, cyan edge tubes,
        glass cabin, four tyres with rim highlights, two red tail lights facing the player and a red pool on the road behind.
        The hitbox stays the old block's: a car reads bigger than it collides, which is the safe direction. */
        h = 1.45; d = 1.5;
        G.add(part(g.panel, m.carBody, 1.9, .56, 3.1, 0, .52, 0));
        G.add(part(g.panel, m.carBody, 1.6, .44, 1.55, 0, .98, -.2));
        G.add(part(g.panel, m.glass, 1.62, .30, 1.5, 0, 1.02, -.2));
        G.add(part(g.panel, m.neonC, 1.94, .035, 3.12, 0, .80, 0));
        G.add(part(g.panel, m.neonC, .035, .34, 3.12, -.95, .56, 0));
        G.add(part(g.panel, m.neonC, .035, .34, 3.12, .95, .56, 0));
        G.add(part(g.panel, m.neonC, 1.94, .035, .06, 0, .30, -1.56));
        /* main 00:24: the roof was this flat violet panel (1.6 x 1.5 slab) - it read as a painted roof, not neon. Two thin tubes
           along the cabin roof edges, the same section as the flank tubes, read as light instead. */
        G.add(part(g.panel, m.neonC, .035, .035, 1.5, -.80, 1.20, -.2));
        G.add(part(g.panel, m.neonC, .035, .035, 1.5, .80, 1.20, -.2));
        G.add(part(g.panel, m.tail, .52, .20, .07, -.60, .64, 1.56)); /* main 12:59: bigger rear panels - two hot bars, not two chips */
        G.add(part(g.panel, m.tail, .52, .20, .07, .60, .64, 1.56));
        G.add(part(g.panel, m.neonC, 1.5, .035, .07, 0, .36, 1.56));
        for (const wx of [-.94, .94]) for (const wz of [-1.02, 1.02]) { const w = new THREE.Mesh(g.wheel, m.tyre); w.position.set(wx, .34, wz); G.add(w);
          const cap = new THREE.Mesh(g.panel, m.rim); cap.scale.set(.06, .2, .2); cap.position.set(wx > 0 ? wx + .12 : wx - .12, .34, wz); G.add(cap); }
        { const pool = new THREE.Mesh(g.carPool, m.carPool); pool.position.set(0, .04, 2.5); G.add(pool); }
        break; }
    }
    { /* heights: the jump limit comes from the guard (JUMP_CLEAR), so no jumpable block can ever be built taller than the player can
         clear. The overhead gate sign (v=1, userData.high) is a SLIDE obstacle and keeps its 2.0 m: the player goes under it, so the
         jump limit does not apply to it, and the guard exempts it by the same `slide` flag. */
      /* main 00:28 (block reads as a wall): the jump apex is exactly 2.000 m (v^2/2g = 10.526316^2 / 2*27.700831) and the
         collision clears a block once the feet pass h-0.1, so a 1.7 m block left only 0.30 m of VISUAL clearance over the top
         (0.40 m on the hitbox) and read as a wall at eye height. Jumpable blocks are capped at 1.45 m: 0.55 m visual, 0.65 m
         on the hitbox, 0.43 s of air above the block. Deliberate deviation from the package (which allowed up to 1.7), reason:
         a jumpable obstacle must read as something you hop, not scrape. JUMP_CLEAR itself is unchanged (the guard still refuses
         anything taller). */
      const BLOCK_H_MAX = 1.45;
      const VH = [1.75, 2.0, 1.8, 1.65, 1.02, 1.6]; const vh = G.userData.high ? VH[v] : Math.min(VH[v], JUMP_CLEAR, BLOCK_H_MAX);
      if (vh !== h) { G.scale.y = vh / h; h = vh; } }
    if (red) G.traverse(o => { if (o.material === m.neonC || o.material === m.neonV || o.material === m.hz) o.material = m.neonR; }); /* the red twin: same model, red outline, lethal */
    return { m: G, h, d, slide: G.userData.high ? 1 : 0 }; } }; })();

/* main 02:28 (the rule, in one place): a car is either the ordinary car or the red lethal twin, and which one is decided
   where the car is BUILT, carried on the entity as `lethal`, and tested at collision. There used to be seven passes that
   dropped cars into the road (pattern, pair, density filler, gap fill, lead-in, per-lane top-up, density floor) and only
   the first two drew a red twin, so a measured run had cars but almost no red ones. Every pass now builds through carAt().
   The red draw is a hash of the car's own distance, not the chunk RNG, so adding cars to a fill pass cannot shift the
   track's one-draw-per-decision stream. */
const RED_P = s => .14 + .055 * levelAt(s); /* 14% at L1, 41% at L6 - the same odds the pattern branch always had */
const hash01 = x => { const t = Math.sin(x * 12.9898 + 78.233) * 43758.5453; return t - Math.floor(t); };
/* main 13:2x: every car in the road is now one of the seventy shapes, drawn from a shuffled deck that is re-dealt each run.
   The shape comes from the deck and from nothing else - no chunk index, no lane, no level, no distance picks it - and the red
   twin is still the distance hash, so colour carries all the danger and shape carries none. */
const carAt = (s, salt = 0, red) => { const d = carDeck.next(); return newCar(THREE, d.fam, d.era, red === undefined ? hash01(s * 1.7 + salt * 31.7) < RED_P(s) : !!red); };
let coinSeqGlobal = 0; /* module scope on purpose: a per-chunk counter resets every chunk and filters nothing */
function buildChunk(ci) { const pg = [];
  const gants = [];
  const rng = mulberry((trackSeed ^ Math.imul(ci + 1, 2654435761)) >>> 0); // per-chunk RNG: chunk content never changes the track (seed reproducible)
  const i0 = ci * CHUNK, i1 = i0 + CHUNK, grp = new THREE.Group(), n = CHUNK + 1;
  const pos = [], uv = [], idx = [], dpos = [], didx = [], rl = [], rli = [];
  for (let j = 0; j < n; j++) {
    const f = pts[i0 + j], v = (i0 + j) * DS / 8;
    for (const sd of [-1, 1]) { const q = f.p.clone().addScaledVector(f.R, sd * HALF); pos.push(q.x, q.y, q.z); uv.push(sd < 0 ? 0 : 1, v); }
    // deck underside
    const L = f.p.clone().addScaledVector(f.R, -HALF).addScaledVector(f.U, -.7), Rr = f.p.clone().addScaledVector(f.R, HALF).addScaledVector(f.U, -.7), M = f.p.clone().addScaledVector(f.U, -1.1);
    dpos.push(L.x, L.y, L.z, M.x, M.y, M.z, Rr.x, Rr.y, Rr.z);
    // rails
    for (const sd of [-1, 1]) { const b = f.p.clone().addScaledVector(f.R, sd * (HALF + .15)); const t = b.clone().addScaledVector(f.U, .75); rl.push(b.x, b.y, b.z, t.x, t.y, t.z); }
  }
  for (let j = 0; j < n - 1; j++) {
    const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    const d = j * 3; didx.push(d, d + 3, d + 1, d + 1, d + 3, d + 4, d + 1, d + 4, d + 2, d + 2, d + 4, d + 5);
    const r = j * 4; for (const o of [0, 1]) { const A = r + o * 2; const A2 = A + 4; rli.push(A, A2, A + 1, A + 1, A2, A2 + 1); rli.push(A, A + 1, A2, A + 1, A2 + 1, A2); }
  }
  const mk = (p, u, i, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (u) g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(i); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m; };
  const road = mk(pos, uv, idx, roadMat); grp.add(road);
  { /* the wet sheen rides the same geometry, a centimetre above the asphalt */
    /* the sheen wash is switched off (opacity 0 since main 01:58), so the quad is not added: it was 11 chunk-sized additive draws of a NaN colour, i.e. the dark ellipse. Material kept for __dbg and blendTheme. */ }
  grp.add(mk(dpos, null, didx, deckMat));
  // rails: top neon strip + dark wall
  const railPts = rl; const rm = mk(railPts, null, rli, steel); rm.material = railMat; grp.add(rm);
  const strip = []; const sidx = [];
  for (let j = 0; j < n; j++) { const f = pts[i0 + j]; for (const sd of [-1, 1]) { const b = f.p.clone().addScaledVector(f.R, sd * (HALF + .15)).addScaledVector(f.U, .8); const c = b.clone().addScaledVector(f.U, .07); strip.push(b.x, b.y, b.z, c.x, c.y, c.z); } }
  for (let j = 0; j < n - 1; j++) { /* owner 05:47 «لسه الخطوط متقطعه ومش متصله»: the kerb was a 2 m bar with a 2 m dark gap, which reads as a string of separate glowing dots; it is one continuous strip now */ const r = j * 4; for (const o of [0, 1]) { const A = r + o * 2, A2 = A + 4; sidx.push(A, A2, A + 1, A + 1, A2, A2 + 1, A, A + 1, A2, A + 1, A2 + 1, A2); } }
  const sm = mk(strip, null, sidx, orangeMat); sm.material = stripMat; grp.add(sm);
  /* wet reflection under every lit bar: a mirrored quad on the road surface, the bar's own length, reaching REFL metres in
     from the kerb, additive, alpha falling off across the width so it fades into the asphalt instead of ending in a line. */
  { const REFL = 5.0, ROWS = 10, rp = [], rc = [], ri = []; /* 2026-12-08 wet road: the smear is the surface. At 4.8% peak it was invisible, so the near asphalt read as void and on a bend the frame said the rider was off the road. The two smears now meet past the centre line, so the deck reads as a wet floor across its whole width while the middle stays dark. */
    for (let j = 0; j < n - 1; j++) { /* art port item 3: the every-other-2 m skip was the dashes in the edge strip and its halo ribbon; both are continuous now */
      const f0 = pts[i0 + j], f1 = pts[i0 + j + 1];
      for (const sd of [-1, 1]) { const base = rp.length / 3;
        for (let r = 0; r < ROWS; r++) { const t = r / (ROWS - 1), a = .065 * Math.pow(1 - t, 1.8);
          for (const f of [f0, f1]) { const q = f.p.clone().addScaledVector(f.R, sd * (HALF - .02 - t * REFL)).addScaledVector(f.U, .035);
            rp.push(q.x, q.y, q.z); rc.push(.02 * a, .82 * a, 1.0 * a, 1.0); } } /* 2026-12-08: the vertex alpha was multiplied twice - once into the colour here and again by the additive blend (SrcAlpha, One) - so a 17% smear landed at 3% and rendered as nothing. The brightness now rides in the colour alone. */
        for (let r = 0; r < ROWS - 1; r++) { const A = base + r * 2; ri.push(A, A + 1, A + 2, A + 1, A + 3, A + 2); } } }
    if (false && ri.length) { /* 2026-12-08: the global cross-road wash is OFF. A uniform tint can never look like a reflection - the road is black between the emitters and each light carries its own column (see the column pass below). */ const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
      rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 4)); rg.setIndex(ri);
      /* main 13:38 (main: the sheen is dead weight now that road-wet draws the wet look): the additive sheen quad is no longer added. */ void 0; if (typeof window !== 'undefined') window.__wetAdded = (window.__wetAdded || 0) + 1; } else if (typeof window !== 'undefined') window.__wetEmpty = (window.__wetEmpty || 0) + 1; }
  // lattice girders under the deck (cross-bracing)
  for (let j = 0; j < CHUNK; j += 4) { const f = pts[i0 + j]; const g2 = new THREE.BoxGeometry(HALF * 2, 3.2, 7.6); const uv = g2.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * HALF * 2 / 3, uv.getY(k) * 1.1);
    const gm = new THREE.Mesh(g2, latticeMat); gm.position.copy(f.p).addScaledVector(f.U, -2.3).addScaledVector(f.F, 3.8); orient(gm, f); grp.add(gm); }
  // edge glow (cheap bloom substitute)
  { const gp = [], gu = [], gi = []; const IN = 1.7;
    for (let j = 0; j < n; j++) { const f = pts[i0 + j]; for (const sd of [-1, 1]) { const o = f.p.clone().addScaledVector(f.R, sd * HALF).addScaledVector(f.U, .06), q = f.p.clone().addScaledVector(f.R, sd * (HALF - IN)).addScaledVector(f.U, .06); gp.push(o.x, o.y, o.z, q.x, q.y, q.z); gu.push(0, 0, 1, 0); } }
    for (let j = 0; j < n - 1; j++) { /* art port item 3: the every-other-2 m skip was the dashes in the edge strip and its halo ribbon; both are continuous now */ for (const o of [0, 1]) { const A = j * 4 + o * 2, B = A + 4; gi.push(A, B, A + 1, A + 1, B, B + 1); } }
    grp.add(mk(gp, gu, gi, glowMat)); }
  /* neon road edging (owner 01:50 «حددي الطريق بالنيون»): the asphalt stays black and unlit - the road is DRAWN by neon
     instead of being lit. Two continuous edge lines and two lane dividers, built from the same track frame as the road, so
     they follow every curve, bend and bank with the surface. Continuous by construction: one unbroken ribbon per line, never
     a dash pattern, so nothing can alias into broken segments at speed. Edge lines are wider and brighter; dividers dimmer. */
  { const col = 0x3fe6ff; /* owner 02:00 «ونفس اللون»: the road edge is the reference's cyan on every level, not a per-level tint */
    const mkLine = (xo, w, op, colr) => { const np = [], ni = [];
      for (let j = 0; j < n; j++) { const f = pts[i0 + j];
        for (const sgn of [-1, 1]) { const q = f.p.clone().addScaledVector(f.R, xo + sgn * w / 2).addScaledVector(f.U, .022); np.push(q.x, q.y, q.z); } }
      for (let j = 0; j < n - 1; j++) { const a = j * 2; ni.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(np, 3)); ng.setIndex(ni);
      const nm = new THREE.MeshBasicMaterial({ color: colr, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }); /* 03:00 (L6 readability): the edge lines were fog-attenuated, so at L6 the road had no line past ~60 m and the deck read as black void. fog:false holds the line along the whole visible length; the falloff the owner wants comes from the glow band under it, not from the line dying */
      const ms = new THREE.Mesh(ng, nm); ms.frustumCulled = false; ms.renderOrder = 3; grp.add(ms); };
    mkLine(-(HALF - .10), .14, .80, col); mkLine(HALF - .10, .14, .80, col); /* owner 02:00: edge lines only. The two lane dividers are gone - no markings on the ground except the road-defining edges. */ }
  /* 2026-12-08 lane dashes (main 12:09): the road had no markings at all, so it read as an empty black field with no lane,
     no width and no speed cue. Bright cyan dashes down both lane boundaries, each with its own smear hanging toward the
     camera, so the lane reads at 30 m and the dashes carry the speed. Period 4 m on, 4 m off at DS=2. */
  { const dp = [], di = [], sp = [], su = [], si = [];
    for (let j = 0; j < n - 1; j++) { if (((i0 + j) % 4) >= 2) continue;
      const f0 = pts[i0 + j], f1 = pts[i0 + j + 1], f2 = pts[Math.max(0, i0 + j - 1)];
      for (const lx of [-LANE / 2, LANE / 2]) {
        const base = dp.length / 3;
        const a = f0.p.clone().addScaledVector(f0.R, lx - .065).addScaledVector(f0.U, .024);
        const b = f0.p.clone().addScaledVector(f0.R, lx + .065).addScaledVector(f0.U, .024);
        const c = f1.p.clone().addScaledVector(f1.R, lx - .065).addScaledVector(f1.U, .024);
        const d = f1.p.clone().addScaledVector(f1.R, lx + .065).addScaledVector(f1.U, .024);
        dp.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
        di.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        const base2 = sp.length / 3;
        const e0 = f2.p.clone().addScaledVector(f2.R, lx - .15).addScaledVector(f2.U, .03);
        const e1 = f2.p.clone().addScaledVector(f2.R, lx + .15).addScaledVector(f2.U, .03);
        const g0 = f0.p.clone().addScaledVector(f0.R, lx - .15).addScaledVector(f0.U, .03);
        const g1 = f0.p.clone().addScaledVector(f0.R, lx + .15).addScaledVector(f0.U, .03);
        sp.push(e0.x, e0.y, e0.z, e1.x, e1.y, e1.z, g0.x, g0.y, g0.z, g1.x, g1.y, g1.z);
        su.push(0, 1, 1, 1, 0, 0, 1, 0);
        si.push(base2, base2 + 1, base2 + 2, base2 + 1, base2 + 3, base2 + 2); } }
    if (di.length) { const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); dg.setIndex(di);
      const dm = new THREE.Mesh(dg, dashMat); dm.frustumCulled = false; dm.renderOrder = 3; grp.add(dm); }
    if (si.length) { const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); sg.setIndex(si);
      const sm2 = new THREE.Mesh(sg, dashReflMat); sm2.frustumCulled = false; sm2.renderOrder = 2; grp.add(sm2); } }
  /* per-emitter wet columns: under each 4 m span of both kerb lines, a 0.62 m wide smear running from the line toward the
     camera, fading out in 4 m, rippled by reflTex. Black between columns. This is the wet look the mockup shows. */
  { const cp = [], cu = [], ci2 = []; const CW = .62, STEP = 2;
    for (let j = 0; j + STEP < n; j += STEP) { const f0 = pts[i0 + j], f1 = pts[i0 + j + STEP];
      for (const sd of [-1, 1]) { const base = cp.length / 3;
        const a = f0.p.clone().addScaledVector(f0.R, sd * (HALF - .14)).addScaledVector(f0.U, .028);
        const b = f0.p.clone().addScaledVector(f0.R, sd * (HALF - .14 - CW)).addScaledVector(f0.U, .028);
        const c = f1.p.clone().addScaledVector(f1.R, sd * (HALF - .14)).addScaledVector(f1.U, .028);
        const d = f1.p.clone().addScaledVector(f1.R, sd * (HALF - .14 - CW)).addScaledVector(f1.U, .028);
        cp.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
        cu.push(0, 1, 1, 1, 0, 0, 1, 0);
        ci2.push(base, base + 1, base + 2, base + 1, base + 3, base + 2); } }
    if (ci2.length) { const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2)); cg.setIndex(ci2);
      const cm = new THREE.Mesh(cg, kerbReflMat); cm.frustumCulled = false; cm.renderOrder = 2; grp.add(cm); } }
  /* L5 "industrial tunnel": real side walls, a ceiling and two lines of ceiling lights, built as strips along the track frame. Skipped on loop chunks so the inverted view stays clear. */
  if (levelAt(i0 * DS) === 4) { let loopy = false; for (let j = 0; j < n; j++) if (pts[i0 + j].kind === 'loop') loopy = true;
    if (!loopy) { const TH2 = 6.6, WH = HALF + .5, wp = [], wu = [], wi = [], cp = [], cu = [], ci2 = [], lp = [], lu = [], li = [];
      for (let j = 0; j < n; j++) { const f = pts[i0 + j];
        for (const sd of [-1, 1]) { const a = f.p.clone().addScaledVector(f.R, sd * WH), b = a.clone().addScaledVector(f.U, TH2); wp.push(a.x, a.y, a.z, b.x, b.y, b.z); wu.push(0, 0, 1, 0); }
        for (const sd of [-1, 1]) { const a = f.p.clone().addScaledVector(f.R, sd * WH).addScaledVector(f.U, TH2); cp.push(a.x, a.y, a.z); cu.push(0, 0); }
        for (const sd of [-1, 1]) { const a = f.p.clone().addScaledVector(f.R, sd * 2.6 - .25).addScaledVector(f.U, TH2 - .05), b = f.p.clone().addScaledVector(f.R, sd * 2.6 + .25).addScaledVector(f.U, TH2 - .05); lp.push(a.x, a.y, a.z, b.x, b.y, b.z); lu.push(0, 0, 1, 0); } }
      for (let j = 0; j < n - 1; j++) { for (const o2 of [0, 1]) { const A = j * 4 + o2 * 2, B = A + 4; wi.push(A, B, A + 1, A + 1, B, B + 1); li.push(A, B, A + 1, A + 1, B, B + 1); } const A = j * 2, B = A + 2; ci2.push(A, B, A + 1, A + 1, B, B + 1); }
      grp.add(mk(wp, wu, wi, tunnelMat)); grp.add(mk(cp, cu, ci2, tunnelMat)); grp.add(mk(lp, lu, li, tunnelLight)); } }
  // parallel suspended roads for depth (as in the approved anchor image)
  for (const [oR, oU, hw, bl] of [[-64, -26, 5, 0], [88, -34, 5, 1], [-140, -60, 6, 1], [150, -45, 6, 0]]) {
    const gp = [], gu = [], gi = [], ep = [], ei = [];
    for (let j = 0; j < n; j++) { const f = pts[i0 + j]; const c = f.p.clone().addScaledVector(f.R, oR); c.y += oU; const rr = f.R.clone().setY(0).normalize();
      for (const sd of [-1, 1]) { const q = c.clone().addScaledVector(rr, sd * hw); gp.push(q.x, q.y, q.z); gu.push(sd < 0 ? 0 : 1, (i0 + j) / 4);
        const e0 = c.clone().addScaledVector(rr, sd * hw), e1 = e0.clone(); e1.y += .5; ep.push(e0.x, e0.y, e0.z, e1.x, e1.y, e1.z); } }
    for (let j = 0; j < n - 1; j++) { const a = j * 2; gi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); const r = j * 4; for (const o of [0, 1]) { const A = r + o * 2, B = A + 4; ei.push(A, B, A + 1, A + 1, B, B + 1); } }
    const dm = mk(gp, gu, gi, deckMat); grp.add(dm);
    const em = mk(ep, null, ei, bl ? blueMat : orangeMat); em.material = bl ? ghostBlue : ghostOrange; grp.add(em);
    if (rng() < .5) { const f = pts[i0 + 10]; const pm = new THREE.Mesh(boxGeo, steel); pm.scale.set(1.2, 90, 1.2); pm.position.copy(f.p).addScaledVector(f.R, oR); pm.position.y = f.p.y + oU - 46; grp.add(pm); }
  }
  // supports, trusses, gantries
  for (let j = 0; j < CHUNK; j += 8) {
    if (pts[i0 + j].kind === 'loop') continue;
    const f = pts[i0 + j], drop = 70 + rng() * 30;
    for (const sd of [-1, 1]) { const m = new THREE.Mesh(boxGeo, steel); m.scale.set(.5, drop, .5); m.position.copy(f.p).addScaledVector(f.R, sd * (HALF - .4)).addScaledVector(f.U, -1 - drop / 2); m.position.y = f.p.y - 1 - drop / 2; grp.add(m); }
    const cb = new THREE.Mesh(boxGeo, steel); cb.scale.set(HALF * 2, .5, .5); cb.position.copy(f.p).addScaledVector(f.U, -1.6); cb.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.R, f.U, f.F.clone().negate())); grp.add(cb);
    if (((ci + (trackSeed & 3)) % 3 === 1 ? rng() < .8 : rng() < .08)) { // overhead gantry (pooled prefab per variant)
      const vr = (rng() * 3) | 0, gj = [0, 8, 12][(rng() * 3) | 0], fg = pts[i0 + gj];
      gateStats['gantTry' + vr] = (gateStats['gantTry' + vr] || 0) + 1; if (!lockerOK((i0 + gj) * DS)) { gateStats.gantRej = (gateStats.gantRej || 0) + 1; continue; } gateStats['gant' + vr] = (gateStats['gant' + vr] || 0) + 1; const G = gantPool[vr].pop() || makeGantry(vr); G.position.copy(fg.p); orient(G, fg); grp.add(G); gants.push(G);
    }
  }
  // industrial steel: lattice towers, platforms, cables, containers, LOCKER panels (no city towers)
  const tops = [];
  const lat = (cx, cy, cz, w, h, d) => { const geo = new THREE.BoxGeometry(w, h, d); const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / 5, uv.getY(k) * h / 5); const t = new THREE.Mesh(geo, latticeMat); t.position.set(cx, cy, cz); grp.add(t); };
  const bx = (m, cx, cy, cz, sx, sy, sz) => { const o = new THREE.Mesh(boxGeo, m); o.scale.set(sx, sy, sz); o.position.set(cx, cy, cz); grp.add(o); return o; };  /* one architectural landmark per level (main 5:56, Hany: "بهوية مختلفة"): every level gets a silhouette you can name from a
     single frame, all built from boxes in code, no imported assets. 0 flat-roof glass slabs, 1 minaret and dome, 2 silos and a
     chimney, 3 timber trestle, 4 glass tower, 5 the mega block. */
  const landmark = (lv, x, y0, z) => {
    if (lv === 0) { bx(blueMat, x, y0 + 26, z, 26, 52, 18); bx(steel, x, y0 + 53, z, 27, 1.2, 19);
      for (let k = 0; k < 5; k++) bx(whiteMat2, x, y0 + 6 + k * 9, z + 9.2, 26, .5, .3); }
    else if (lv === 1) { bx(whiteMat2, x, y0 + 30, z, 2.6, 60, 2.6); bx(whiteMat2, x, y0 + 61, z, 4.2, 2, 4.2);
      bx(orangeMat, x, y0 + 64, z, 1.2, 6, 1.2);
      bx(whiteMat2, x + 12, y0 + 8, z, 16, 16, 16); bx(whiteMat2, x + 12, y0 + 18, z, 11, 5, 11); bx(whiteMat2, x + 12, y0 + 22, z, 6, 4, 6); }
    else if (lv === 2) { for (let k = 0; k < 3; k++) bx(steel, x + k * 8, y0 + 16, z, 7, 32, 7);
      bx(containerMat, x + 26, y0 + 26, z, 3, 52, 3); bx(redLight, x + 26, y0 + 53, z, 1, 1, 1); }
    else if (lv === 3) { for (let k = 0; k < 5; k++) bx(woodMat, x + k * 7, y0 + 12, z, 1.4, 24, 1.4);
      bx(woodMat, x + 14, y0 + 24, z, 36, 1.6, 3); }
    else if (lv === 4) { bx(blueMat, x, y0 + 45, z, 14, 90, 14); bx(steel, x, y0 + 91, z, 15, 1.4, 15); bx(whiteMat2, x, y0 + 96, z, 2, 8, 2); }
    else { bx(containerMat, x, y0 + 35, z, 44, 70, 30); bx(orangeMat, x, y0 + 71, z, 30, 2, 20); bx(steel, x, y0 + 80, z, 10, 16, 10); }
  };

  const nT = Math.min(1, Math.max(0, ci % 4 === 0 ? 1 : 0) + 0 * (rng() * 2 | 0));
  for (let q = 0; q < nT; q++) {
    const lvT = levelAt(i0 * DS);
    const jj = (rng() * CHUNK | 0), f = pts[i0 + jj]; let side = rng() < .5 ? -1 : 1, off = 110 + rng() * 120; const kr = (rng() * 4) | 0, kind = (lvT === 0 || lvT === 1) ? (kr < 2 ? 0 : kr) : (lvT === 2 || lvT === 3) ? (kr === 0 ? 3 : kr) : kr; /* silhouette per level: L1/L2 half low blocks, L3/L4 more spires (main 5:38) */
    const hm = THW[lvT][0], wm = THW[lvT][1];
    const h = (kind === 3 ? 90 + rng() * 120 : kind === 0 ? 22 + rng() * 55 : 35 + rng() * 140) * hm, w = (kind === 3 ? 2.5 + rng() * 1.5 : 5 + rng() * 10) * wm;
    { /* scenery clearance: towers are 35-210 m tall, so they must not stand on ANY road section (a curve can bring the track back to a tower placed beside an earlier section). A clashing tower is RELOCATED (further out, then the other side, no extra rng draws), skipped only if 16 tries clash */
      const clr = w * .75 + 6, j0 = Math.max(0, i0 - 150), j1 = Math.min(pts.length - 1, i0 + CHUNK + 250); let placed = false; gateStats.towersTried = (gateStats.towersTried || 0) + 1;
      for (let k = 0; k < 8 && !placed; k++) for (const sg of [1, -1]) { const sd2 = side * sg, of2 = off + 25 * k, bx0 = f.p.x + f.R.x * sd2 * of2, bz0 = f.p.z + f.R.z * sd2 * of2; let clash = false; for (let j = j0; j <= j1; j++) { const dx = pts[j].p.x - bx0, dz = pts[j].p.z - bz0; if (dx * dx + dz * dz < clr * clr) { clash = true; break; } } if (!clash) { placed = true; if (k > 0 || sg < 0) gateStats.towersMoved = (gateStats.towersMoved || 0) + 1; side = sd2; off = of2; break; } }
      if (!placed) { gateStats.towersSkipped = (gateStats.towersSkipped || 0) + 1; continue; } }
    const base = f.p.clone().addScaledVector(f.R, side * off); const by = f.p.y - 45 + h / 2 - rng() * 25; base.y = by; const top = base.clone(); top.y = by + h / 2;
    if (kind === 1) { const h1 = h * .58; lat(base.x, by - h / 2 + h1 / 2, base.z, w, h1, w); lat(base.x, by - h / 2 + h1 + (h - h1) / 2, base.z, w * .6, h - h1, w * .6); bx(steel, base.x, by - h / 2 + h1, base.z, w + 2.4, .8, w + 2.4); bx(orangeMat, base.x, by - h / 2 + h1 - .5, base.z, w + 2.5, .16, w + 2.5); }
    else lat(base.x, by, base.z, w, h, w);
    for (const cx of [-1, 1]) for (const cz of [-1, 1]) bx(steel, base.x + cx * w / 2, by, base.z + cz * w / 2, kind === 3 ? .3 : .5, h, kind === 3 ? .3 : .5);
    if (kind !== 3) for (let y = -h / 2 + 10 + rng() * 8; y < h / 2 - 4; y += 20 + rng() * 22) { bx(steel, base.x, by + y, base.z, w + 3, .6, w + 3); bx(rng() < .7 ? orangeMat : blueMat, base.x, by + y - .38, base.z, w + 3.1, .16, w + 3.1); if (rng() < .3) bx(containerMat, base.x + (rng() - .5) * 2, by + y + 1.6, base.z, 6, 2.6, 2.4); if (rng() < .45) bx(redLight, base.x + (w + 3) / 2, by + y + .9, base.z + (w + 3) / 2, .5, .5, .5); }
    else for (let y = -h / 2 + 25; y < h / 2; y += 28 + rng() * 10) bx(redLight, base.x, by + y, base.z + w / 2 + .3, .6, .6, .6);
    if (kind === 2) { const jl = w * 2.6, dir = rng() < .5 ? -1 : 1; bx(steel, base.x + dir * jl * .3, top.y + 2, base.z, jl, 1.3, 1.3); bx(orangeMat, base.x + dir * jl * .3, top.y + 1.3, base.z, jl, .14, 1.4); bx(containerMat, base.x - dir * jl * .22, top.y + 2, base.z, 3.4, 2.2, 2.4); bx(steel, base.x, top.y + 5, base.z, .5, 7, .5); bx(redLight, base.x + dir * jl * .8, top.y + 1.2, base.z, .7, .7, .7); }
    // cable crossarm with two insulator points (cable attach)
    const arm = Math.max(w * .9, 3.4); bx(steel, base.x, top.y + .6, base.z, arm * 2, .35, .35);
    const tipL = new THREE.Vector3(base.x - arm, top.y + 1.5, base.z), tipR = new THREE.Vector3(base.x + arm, top.y + 1.5, base.z);
    for (const tp of [tipL, tipR]) bx(orangeMat, tp.x, top.y + 1.05, tp.z, .22, .9, .22);
    bx(redLight, base.x, top.y + (kind === 3 ? 4.5 : 2.4), base.z, kind === 3 ? 1.1 : .9, kind === 3 ? 1.1 : .9, kind === 3 ? 1.1 : .9);
    tops.push({ j: jj, side, L: tipL, R: tipR });
    if (ci % 8 === 0) { const lo2 = w + 30; landmark(lvT, base.x + f.R.x * side * lo2, by - h / 2, base.z + f.R.z * side * lo2); }
    if (rng() < .5 && lockerOK((i0 + jj) * DS)) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.6, w * .5), lockerMat); sg.position.set(base.x, by + h / 2 - 8, base.z + w / 2 + .3); sg.lookAt(f.p.x, sg.position.y, f.p.z); if (kind !== 3) grp.add(sg); }
  }
  tops.sort((u, v) => u.j - v.j);
  for (let q = 1; q < tops.length; q++) { if (tops[q].side !== tops[q - 1].side) continue; for (const k of ['L', 'R']) { const A = tops[q - 1][k], B = tops[q][k]; const sag = A.clone().lerp(B, .5); sag.y -= 4 + A.distanceTo(B) * .04; grp.add(rod(A, sag, .1, cableMat)); grp.add(rod(sag, B, .1, cableMat)); } }
  // loop environment: arches with lights + tower forest around the loop so the inverted view has a world
  const loopJ = []; for (let j = 0; j < CHUNK; j++) if (pts[i0 + j].kind === 'loop') loopJ.push(j);
  if (loopJ.length && PROFILE !== 'LOW') {
    for (let n = 0; n < loopJ.length; n += 3) { const f = pts[i0 + loopJ[n]];
      for (const sd of [-1, 1]) { const m = new THREE.Mesh(boxGeo, steel); m.scale.set(.35, 6.5, .4); m.position.copy(f.p).addScaledVector(f.R, sd * (HALF + .6)).addScaledVector(f.U, 3.2); orient(m, f); grp.add(m); const l = new THREE.Mesh(boxGeo, n % 6 ? orangeMat : blueMat); l.scale.set(.25, 1.2, .3); l.position.copy(f.p).addScaledVector(f.R, sd * (HALF + .45)).addScaledVector(f.U, 5.2); orient(l, f); grp.add(l); }
      if (n % 6 === 0) { const rf = new THREE.Mesh(boxGeo, steel); rf.scale.set(HALF * 2 + 1.6, .3, .4); rf.position.copy(f.p).addScaledVector(f.U, 6.6); orient(rf, f); grp.add(rf); const rl = new THREE.Mesh(boxGeo, orangeMat); rl.scale.set(HALF * 2, .1, .2); rl.position.copy(f.p).addScaledVector(f.U, 6.35); orient(rl, f); grp.add(rl); } }
    for (let n = 0; n < loopJ.length; n += 4) { const f = pts[i0 + loopJ[n]]; for (const sd of [-1, 1]) {
      const off = 22 + rng() * 26, h = 90 + rng() * 80, w = 5 + rng() * 5; const bp = f.p.clone().addScaledVector(f.R, sd * off); const y0 = f.p.y - 60, y1 = y0 + h + 60 + rng() * 40; bp.y = (y0 + y1) / 2;
      lat(bp.x, bp.y, bp.z, w, y1 - y0, w); for (const cx of [-1, 1]) for (const cz of [-1, 1]) bx(steel, bp.x + cx * w / 2, bp.y, bp.z + cz * w / 2, .45, y1 - y0, .45);
      for (let y = y0 + 10; y < y1 - 4; y += 18 + rng() * 10) { bx(steel, bp.x, y, bp.z, w + 2.6, .5, w + 2.6); bx(rng() < .6 ? orangeMat : blueMat, bp.x, y - .3, bp.z, w + 2.7, .14, w + 2.7); }
      bx(redLight, bp.x, y1 + 1.4, bp.z, .9, .9, .9); } }
  }
  // tunnel rings
  for (let j = 0; j < CHUNK; j += 4) { const f = pts[i0 + j]; if (!f.tunnel) continue;
    for (const sd of [-1, 1]) { const m = new THREE.Mesh(boxGeo, steel); m.scale.set(.35, 7, .5); m.position.copy(f.p).addScaledVector(f.R, sd * (HALF + .5)).addScaledVector(f.U, 3.5); orient(m, f); grp.add(m); }
    for (const sd of [-1, 1]) { const led = new THREE.Mesh(boxGeo, (i0 + j) % 8 ? orangeMat : blueMat); led.scale.set(.6, .3, .6); led.position.copy(f.p).addScaledVector(f.R, sd * (HALF + .5)).addScaledVector(f.U, 5.5); orient(led, f); grp.add(led); } }
  const pgm = bake(grp, pg);
  world.add(grp);
  // entities
  const ents = [], L = levelAt(i0 * DS), TH = THEME[L];
  const mkHaz = (col) => hazMats[col] || (hazMats[col] = new THREE.MeshStandardMaterial({ map: hazard, color: col, roughness: .5, metalness: .5, emissive: col, emissiveIntensity: .25 }));
  const place = (e, up) => { const r = rowPos(e.s, (e.x !== undefined ? e.x : e.lane * LANE), up); e.m.position.copy(r.p); orient(e.m, r.f); e.baseP = r.p.clone(); e.f = r.f; };
  const startS = i0 * DS, chunkIdx = ci;
  const first = startS < 10, recovery = chunkIdx % 5 === 4 || pts[i0 + 10].intense || first;
  if (!first) {
    const s0 = startS + 6 + rng() * 6, lane = (rng() * 3 | 0) - 1, roll = rng();
    const flatAt = (sx) => { const q = pts[Math.min(pts.length - 1, Math.floor(sx / DS))]; return Math.abs(q.k) < .004 && Math.abs(q.roll) < .06 && Math.abs(q.pitch) < .06; };
    let coinLineN = 0;
const coinLine = (ls0, s1, cnt, gap, ymod) => { const ls = Math.max(-1, Math.min(1, ls0 | 0)); /* review: coins were floating past the right kerb - the lane is clamped to the three the player can reach */
  /* owner 01:47 «خفي العملات شويه ... خلي الفكره تبقي هي فن اللاعب»: the road was carpeted. Every other line is dropped and the
     rest are shortened, so a coin is something to go and get rather than something the player runs through. Deterministic: a
     counter, not Math.random, so the fixed level seed still produces the same layout every run. */
  coinLineN++; if ((coinSeqGlobal++) % 28 !== 0) return; cnt = Math.max(2, Math.round(cnt * 0.45)); /* main 06:34: measured properly from the entity distances, L1 was 84 per km (about 210 per 2.5 km). Halving the line rate targets about 42 per km */ /* main 06:25: measured 392 per 2.5 km on L1 with one line in five; one in fourteen and a little shorter puts it near 110 */ /* main 05:52 item 5: a measured L1 run held 562 coins in 2.5 km - the road was carpeted. The gate counter is GLOBAL: coinLineN was reset per chunk, so with one call per chunk the per-chunk counter never filtered anything. One line in five, half length. */ for (let c = 0; c < cnt; c++) { const m = new THREE.Object3D(); const e = { type: 'coin', s: s1 + c * gap, lane: ls, y: 1.0 + (ymod && flatAt(s1 + c * gap) ? ymod(c, cnt) : 0), m, alive: true }; ents.push(e); place(e, e.y); } };
    if (recovery) {
      if (pts[i0 + 10].kind === 'loop') coinLine(0, startS + 2, 15, 2.5); else coinLine(lane, s0, 10, 2.4, (c, n) => Math.sin(c / (n - 1) * Math.PI) * .8);
      if (startS - lastPU >= 400 && !pts[i0].intense) { lastPU = startS; const kinds = ['shield', 'magnet', 'speed', 'boost']; const kd = kinds[(rng() * 4) | 0]; const pm = makePU(kd); grp.add(pm); const e = { type: 'pu', kind: kd, s: s0 + 10 * 2.4 + 4, lane, m: pm, alive: true }; ents.push(e); place(e, 1.2); }
    } else if (roll < TH.rate) {
      const t = rng(), prog0 = lvlProg(s0 + 10), twoSlot = L >= 3 || prog0 > .8; /* the last 20% of every level gets a second, closer obstacle (main 5:16) */
      /* six hazard types from L1 on (main 3:20): lane change 55% (block, wall, mover), jump 25% (pit, low block), slide 20% (bar, elec).
         The order is fixed, never randomised: the same run always meets the same sequence. */
      let pat = t < .20 ? 'block' : t < .38 ? 'wall' : t < .53 ? 'mover' : t < .68 ? 'pit' : t < .85 ? 'bar' : 'elec';
      const so = s0 + 10 + (L >= 3 ? 4 : 0);
      const redP = 0.14 + 0.055 * L; /* main 02:26: the chance a car is the red twin - 14% at L1 rising to 41% at L6, so every level has lethal traffic and the share grows with difficulty */
      { const prog = lvlProg(so), band = prog < .2 ? 0 : 1;
        /* main 02:24: each level introduces ONE hazard and teaches it alone in its first fifth; nothing new arrives later, and
           L6 is the only level that is all combinations. Was: L1 met four kinds at once and L4/L5/L6 introduced nothing new. */
        const byLevel = [['block'], ['block', 'bar'], ['block', 'bar', 'wall'], ['block', 'bar', 'wall', 'pit', 'elec'], ['block', 'bar', 'wall', 'pit', 'elec', 'mover'], ['block', 'bar', 'wall', 'pit', 'elec', 'mover']];
        const list = byLevel[Math.max(0, Math.min(5, L))];
        let allow = (band === 0 && list.length > 1) ? [list[list.length - 1]] : list;
        if (allow.indexOf(pat) < 0) pat = allow[Math.floor(so * 7) % allow.length]; } if (typeof window !== 'undefined' && window.__kinds) window.__kinds.push({ lv: L, prog: +lvlProg(so).toFixed(3), pat }); /* probe only */ /* a level opens with one or two types and ends with all of them (main 5:16) */
      let firstCarLethal = false; /* main 14:10: the pair rule reads the FIRST car of the pair from this local, set at each spawn site, never from the entity array */
      if (pat === 'pit') { /* every obstacle is a car (main 05:59, defect 2). The hole in the deck is gone: a low car sits in the lane and is jumped exactly as the hole was, and its height is under 1.45 m so the arc clears it. */
        const ov = carAt(so, 7); grp.add(ov.m); const e = { type: 'block', s: so, lane, h: ov.h, d: ov.d, w: ov.w, m: ov.m, lethal: !!ov.m.userData.lethal }; ents.push(e); place(e, 0); firstCarLethal = !!e.lethal;
        coinLine(lane, so - 9, 4, 2.2);
      } else if (pat === 'block') {
        const rr = rng() < redP; const ov = carAt(so, 1, rr); /* main 14:08: every block spawn goes through the car deck. The 16% primitive-sign branch is gone - it had no family colour, no red twin and could never be lethal, so one obstacle in six was not one of his seventy. */ grp.add(ov.m); const e = { type: 'block', s: so, lane, h: ov.h, d: ov.d, w: ov.w, m: ov.m, lethal: !!ov.m.userData.lethal }; ents.push(e); place(e, 0); firstCarLethal = !!e.lethal;
        coinLine(lane === 1 ? 0 : lane + 1, so - 8, 5, 2.0);
      } else if (pat === 'bar' || pat === 'elec') { /* the slide gate is gone (main 05:59: every obstacle is a car, the gate included). A car cannot be ducked under, so both slide obstacles are jumpable cars now; the slide input stays for the yellow shatter, which is held for tomorrow. */
        const ov = carAt(so, 11); grp.add(ov.m); const e = { type: 'block', s: so, lane, h: ov.h, d: ov.d, w: ov.w, m: ov.m, lethal: !!ov.m.userData.lethal }; ents.push(e); place(e, 0); firstCarLethal = !!e.lethal;
        coinLine(lane, so - 12, 5, 2.0);
      } else if (pat === 'wall') { /* the barrier wall became two cars in the two lanes he is not in: the same forced lane change, with real traffic instead of a purple slab */
        for (let k = -1; k <= 1; k++) if (k !== lane) { const ov = carAt(so, 3 + k); grp.add(ov.m); const e = { type: 'block', s: so, lane: k, h: ov.h, d: ov.d, w: ov.w, m: ov.m, lethal: !!ov.m.userData.lethal }; ents.push(e); place(e, 0); firstCarLethal = !!e.lethal; }
        coinLine(lane, so - 10, 5, 2.0);
      } else { /* the sweeping barrier became a car doing the same sweep: it drifts across lanes -1..0 and lane +1 is always free. The sweep is driven by e.type === 'mover' in the update, so the type stays and the mesh is a car. */
        const ov = carAt(so, 17); grp.add(ov.m); const e = { type: 'mover', s: so, lane: -1, x: 0, h: ov.h, d: ov.d, m: ov.m, lethal: false, ph: rng() * 6.28, period: 2.4 }; ents.push(e); place(e, .8); firstCarLethal = !!e.lethal;
        coinLine(1, so - 8, 6, 2.0);
      }
      if (twoSlot && rng() < (lvlProg(so) > .8 ? .85 : lvlProg(so) > .2 ? .6 : .25)) { /* main 02:24: the second obstacle of a pair sits at least 0.60 s of travel after the first - a hard floor, not an average. At L6's 72.5 m/s that is 43.5 m, and it is also 5x the 0.115 s a lane change takes, so the gap is physically passable. */ const need2 = speedAt(so) * .60; let lane2 = (rng() * 3 | 0) - 1; if (lane2 === lane) lane2 = lane === 1 ? 0 : lane + 1; const so2 = so + Math.max(18, need2) + 5.6; /* main 13:3x: the 0.60 s floor is measured centre to centre, so with real bodies the clear road between two cars is the gap minus half of each body. 5.6 m is the worst case, two 5.5 m cars, so the floor holds for any pair the deck can deal - a shape rule alone cannot do it, because even two 4.6 m cars need 4.6 m of allowance. */ const rr2 = !firstCarLethal; const ov = carAt(so2, 2, rr2); /* main 14:08, the pair rule: one lethal per pair, decided once. The second car of a pair is the red twin exactly when the first was not, so the pair never carries two lethal cars and never carries none. No second roll. */ grp.add(ov.m); const e = { type: 'block', s: so2, lane: lane2, h: ov.h, d: ov.d, w: ov.w, m: ov.m, lethal: !!ov.m.userData.lethal, pair: lvlProg(so2) > .8 ? 1 : 0 }; ents.push(e); place(e, 0); if (window.__pairLog) window.__pairLog.push({ so: Math.round(so), so2: Math.round(so2), first: firstCarLethal, want: rr2, got: !!e.lethal, lane: lane, lane2 }); }
    } else coinLine(0, startS + 3, 6, 2.6); /* the opening: a coin line in the player's own lane from metre 3, so the first seconds always have something to collect */
  }
  /* fairness gate (p24): every obstacle must be readable >= 1.2 s before impact at design speed. Sight line from where the camera is at that moment (7.5 m behind, 3.2 m up) to the obstacle top must clear the road surface in between (crests, dips, loops). Failing obstacles are REMOVED (never moved sideways: that could hide a free lane). */
  for (let k = ents.length - 1; k >= 0; k--) { const e = ents[k]; if (!(e.type === 'block' || e.type === 'wall' || e.type === 'bar' || e.type === 'mover')) continue; gateStats.checked++;
    if (window.__noSight || sightOK(e)) continue; gateStats.removed++; gateStats.removedLog.length < 50 && gateStats.removedLog.push({ type: e.type, s: Math.round(e.s) }); if (e.m.parent) e.m.parent.remove(e.m); if (e.m.userData.pool) { for (const ch of [...e.m.children]) e.m.remove(ch); putObs(e.m); } ents.splice(k, 1); }
  /* density filler: a chunk that took the recovery/coin branch still gets one obstacle when the road is due for one, so
     the "something happening every second" target is met without taking the coin sections away. Alternates cone and
     barrier by chunk index (no extra rng draw) and never takes the lane the coin line uses. */
  if (!ents.some(e => !(e.type === 'coin' || e.type === 'pu')) && startS - lastObsS >= speedAt(startS) * 1.15) {
    const laneF = (ci % 2) ? 1 : -1, sf = startS + 14, cone = (ci % 2) === 0; let g; /* side lanes: the recovery coin line owns the middle */
    let ovf = null;
    if (cone) { g = new THREE.Group(); const cm = new THREE.Mesh(coneGeo, orangeMat); cm.position.y = .43; g.add(cm); const bs = new THREE.Mesh(boxGeo, steel); bs.scale.set(.5, .06, .5); bs.position.y = .03; g.add(bs); }
    else { ovf = carAt(sf, 1); g = ovf.m; }
    grp.add(g); const e = { type: 'block', s: sf, lane: laneF, h: cone ? .9 : ovf.h, d: cone ? .7 : ovf.d, w: cone ? undefined : ovf.w, m: g, lethal: !cone && !!g.userData.lethal }; ents.push(e); place(e, 0); lastObsS = sf;
  }
  /* spacing gate: at the raised top speed a fixed 18 m pair is only 0.43 s of reaction at 41 m/s. Any obstacle closer
     than 0.9 s of travel to the one before it is REMOVED (same path as the sight gate), so what is left is always
     readable. Removal only ever opens the road, never hides a free lane. */
  { const sp = ents.filter(e => !(e.type === 'coin' || e.type === 'pu')).sort((a, b) => a.s - b.s); let prevS = lastKeptS; /* carried across chunk boundaries: a pair that straddles two chunks used to slip through the gate */
    for (const e of sp) { const need = speedAt(e.s) * reactAt(e.s); if (e.s - prevS < need) { gateStats.spacingRemoved = (gateStats.spacingRemoved || 0) + 1;
        if (e.m.parent) e.m.parent.remove(e.m); if (e.m.userData.pool) { for (const ch of [...e.m.children]) e.m.remove(ch); putObs(e.m); } const k = ents.indexOf(e); if (k >= 0) ents.splice(k, 1); continue; }
      prevS = e.s; } lastKeptS = prevS; }
  /* gap fill: the player must never see more than one second of empty road. After every gate has run, any gap longer
     than 0.95 s of travel gets one more obstacle dropped into it at 0.92 s, in a lane that is not the previous
     obstacle's lane, so a free lane always exists. Deterministic lane choice, no rng draw, so the track RNG stream
     stays aligned with the one-draw-per-decision rule. */
  { const obs = () => ents.filter(e => !(e.type === 'coin' || e.type === 'pu')).sort((a, b) => a.s - b.s);
    let n = 0; for (let guard = 0; guard < 12; guard++) {
      const list = obs(); let inserted = false;
      for (let i = 0; i < list.length; i++) { const a = list[i], b2 = list[i + 1];
        const cap = Math.min(20, speedAt(a.s) * .95); if (b2 && b2.s - a.s <= cap) continue;
        const sf = a.s + Math.min(19, speedAt(a.s) * .92);
        if (sf - a.s < speedAt(sf) * .5) continue;
        const q = pts[Math.min(pts.length - 1, Math.floor(sf / DS))]; if (!q) continue;
        /* twisty sections used to be skipped wholesale, which is why L4-L6 went sparse (measured: 40 m gaps). They are
           filled now, but only where the sight line still clears the road, so nothing is added that cannot be read. */
        const laneF = (a.lane === 0) ? ((n % 2) ? 1 : -1) : 0;
        
        if (b2 && b2.s - sf < speedAt(sf) * .45) continue;
        const ov = carAt(sf, 2); grp.add(ov.m);
        const e = { type: 'block', s: sf, lane: laneF, h: ov.h, d: ov.d, w: ov.w, m: ov.m, lethal: !!ov.m.userData.lethal }; ents.push(e); place(e, 0); n++; inserted = true; break; }
      if (!inserted) break; }
    /* lead-in pass: the loop above only looks forward from obstacles inside this chunk, so the gap between the previous
       chunk's last obstacle and this chunk's first one was never filled. Fill it here, independent of the gates above. */
    { const prev = lastKeptS < -1e8 ? startS - 8 : lastKeptS; const first = obs()[0]; const endS = first ? first.s : startS + CHUNK * DS + 40;
      let cur = prev, k = 0; while (k++ < 6) { const sp = speedAt(cur), sf = Math.max(cur + sp * .9, startS + 4); if (sf > endS - sp * .45 || sf > startS + CHUNK * DS - 2) break; if (endS - cur <= sp * .95) break;
        const q = pts[Math.min(pts.length - 1, Math.floor(sf / DS))]; if (!q) break;
        const ov = carAt(sf, 3); grp.add(ov.m); const e = { type: 'block', s: sf, lane: (k % 3) - 1, h: ov.h, d: ov.d, w: ov.w, m: ov.m, lethal: !!ov.m.userData.lethal }; ents.push(e); place(e, 0); cur = sf; n++; } }
    gateStats.gapFilled = (gateStats.gapFilled || 0) + n;
    const fin = obs(); if (fin.length) lastKeptS = fin[fin.length - 1].s; }
  /* per-lane top-up: a player who never changes lane must still meet something every 30 m. For each lane, drop one block
     in the middle of any gap longer than 30 m, provided it stays at least 25 m from both neighbours in that lane (the
     spacing gate's own minimum). Bar, wall and mover types block all three lanes, so they count for every lane. */
  { const byLane = { '-1': [], '0': [], '1': [] };
    for (const e of ents) { if (e.type === 'coin' || e.type === 'pu') continue;
      if (e.type === 'wall' || e.type === 'bar' || e.type === 'mover') { for (const L of ['-1', '0', '1']) byLane[L].push(e.s); continue; }
      if (byLane[e.lane]) byLane[e.lane].push(e.s); }
    let n = 0;
    for (const L of ['-1', '0', '1']) { const a = [...new Set(byLane[L])].sort((x, y) => x - y); /* a wall's two pieces share one s and both push it into every lane */
      for (let i = 0; i < a.length - 1 && n < 10; i++) { const g = a[i + 1] - a[i]; if (g <= 25) continue; const sf = a[i] + g / 2;
        const minSep = Math.max(12, speedAt(sf) * .85); /* readable at the speed of that metre, not a flat 25 m */
        if (sf - a[i] < minSep || a[i + 1] - sf < minSep) { /* cannot be split safely: fill it with a coin arc instead of a second obstacle */
          if (Math.round(a[i]) & 1) continue; /* main 06:36: half of these gap arcs are dropped - they, not the coin lines, were most of the 79 coins per km */
          const n2 = Math.max(3, Math.min(5, Math.round(g / 5.0)));
          for (let c2 = 1; c2 < n2; c2++) { /* every coin inside the arcs that survive: with every other arc dropped, L1 measured 24 per km, under the ~40 target */ const sc2 = a[i] + g * c2 / n2; const q2 = pts[Math.min(pts.length - 1, Math.floor(sc2 / DS))]; if (!q2 || q2.kind === 'loop') continue;
            if (ents.some(e => e.type === 'coin' && e.lane === +L && Math.abs(e.s - sc2) < 1.6)) continue;
            const m2 = new THREE.Object3D(); const e2 = { type: 'coin', s: sc2, lane: +L, y: .9 + Math.sin(c2 / n2 * Math.PI) * .7, m: m2, alive: true }; ents.push(e2); place(e2, e2.y); gateStats.arcCoins = (gateStats.arcCoins || 0) + 1; }
          continue; }
        const q = pts[Math.min(pts.length - 1, Math.floor(sf / DS))]; if (!q || q.kind === 'loop') continue;
        const ov = carAt(sf, 4); grp.add(ov.m);
        const e = { type: 'block', s: sf, lane: +L, h: ov.h, d: ov.d, m: ov.m, lethal: !!ov.m.userData.lethal }; ents.push(e); place(e, 0); n++; } }
    gateStats.laneFilled = (gateStats.laneFilled || 0) + n; }
  /* coin stream: REMOVED (owner 01:47 «مش لازم كل الطريق مفروش عملات كده ... خلي الفكره تبقي هي فن اللاعب»). This pass put
     one coin every 10 m in the player's own lane - a carpet he collected by doing nothing. Coins now come only from the
     coinLine calls beside obstacles and from the arcs in gaps, so getting one costs a lane change or a risk. */
  gateStats.coinStream = 0;
  /* per-lane spacing: a player who stays in one lane must still get >= 25 m (reaction time) between obstacles of that lane. A block that is too close to the previous one in its lane moves to the side lane with the largest gap. Runs after the fills, before the grace zone. */
  { const lst = ents.filter(e => !(e.type === 'coin' || e.type === 'pu')).sort((a, b) => a.s - b.s);
    for (const e of lst) { if (e.type === 'wall' || e.type === 'mover' || e.type === 'bar') { for (let i = 0; i < 3; i++) lastLane[i] = e.s; continue; }
      let li = e.lane + 1; { let best = -1, bg = -1; for (let i = 0; i < 3; i++) { const g = e.s - lastLane[i]; if (g > bg) { bg = g; best = i; } }
        if (bg >= 25 && best !== li && bg > e.s - lastLane[li] + 8) { e.lane = best - 1; place(e, 0); gateStats.laneMoved = (gateStats.laneMoved || 0) + 1; li = best; } }
      lastLane[li] = e.s; } }
  /* grace zone: no obstacle in the first 25 m of a level (under 2 s of road), so a first-time player gets a beat to read the screen without a long empty run. Runs after every generator and fill pass. */
  for (let k = ents.length - 1; k >= 0; k--) { const e = ents[k]; if (e.type === 'coin' || e.type === 'pu') continue; let inG = false; for (let i = 0; i < 6; i++) { const lv = LV[i]; if (e.s >= lv && e.s < lv + 25) inG = true; }
    if (!inG) continue; gateStats.grace = (gateStats.grace || 0) + 1; if (e.m.parent) e.m.parent.remove(e.m); if (e.m.userData.pool) { for (const ch of [...e.m.children]) e.m.remove(ch); putObs(e.m); } ents.splice(k, 1); }
  /* density per level (main 4:34): L1 one hazard every ~70 m, L6 one every ~37 m. The fill passes were level-blind, so L1 came out
     DENSER than L6 (measured 8.1 m mean gap vs 21.2 m). This thins by distance, keeping the first hazard of each cluster. */
  { const hz = ents.filter(e => !(e.type === 'coin' || e.type === 'pu')).sort((a, b) => a.s - b.s);
    let last = -1e9;
    for (const e of hz) { if (e.pair) { last = Math.max(last, e.s); continue; } /* a deliberate pair in the last 20% survives the thinning (main 5:34) */ const keep = Math.max(gapAt(e.s), gapFloor(e.s)); if (e.s - last < keep) { if (e.m.parent) e.m.parent.remove(e.m); const i = ents.indexOf(e); if (i >= 0) ents.splice(i, 1); gateStats.thinned = (gateStats.thinned || 0) + 1; continue; } last = e.s; } }
  /* density floor (main 5:16): thinning can only remove, so a stretch the generator left sparse never reached its band
     target. This drops a pooled obstacle into the middle of any gap wider than 1.7x the target for that distance. */
  { const hz2 = ents.filter(e => !(e.type === 'coin' || e.type === 'pu')).sort((a, b) => a.s - b.s);
    for (let i = 1; i < hz2.length; i++) { const gp = hz2[i].s - hz2[i - 1].s, tgt = Math.max(gapAt(hz2[i - 1].s), gapFloor(hz2[i - 1].s));
      if (gp <= tgt * 1.30) continue; const mid = (hz2[i].s + hz2[i - 1].s) / 2, ln = ((ci + i) % 3) - 1;
      if (lvlProg(mid) < .2) continue; /* the opening fifth is left to the generator: filling it made levels open denser than they ended (main 5:34) */
      const ov = carAt(mid, 5); grp.add(ov.m);
      const e = { type: 'block', s: mid, lane: ln, h: ov.h, d: ov.d, w: ov.w, m: ov.m, lethal: !!ov.m.userData.lethal }; ents.push(e); place(e, 0); } }
  /* variety pass (main 3:20): the fill and spacing passes emit almost nothing but blocks (measured 91 block / 1 bar / 1 wall over 360 m in L1),
     so the six hazard types never actually met the player. Every 6th block past 60 m becomes a pit, and every 7th of the rest a bar gate,
     so lane change, jump and slide all show up in a normal run. Deterministic: same seed, same sequence. */
  { let bi = 0, si = 0;
    for (const e of ents) { if (e.type !== 'block' || e.s < 60 || !e.m.parent) continue; bi++; const early = lvlProg(e.s) < .2; /* the opening fifth of a level stays on two types (main 5:16) */
      /* every obstacle is a car (main 05:59, defect 2). This pass is what was actually putting pits, electric gates and bar
         gates on the road: it converted blocks after the fact. It now only re-bodies a block as a different car, so a run still
         meets five car bodies and their red twins, and nothing inert reaches the player. */
      if (!early && bi % 6 === 2) { const ov = carAt(e.s, 23); e.m.parent.remove(e.m); grp.add(ov.m); e.type = 'block'; e.lethal = !!ov.m.userData.lethal; e.h = ov.h; e.d = ov.d; e.w = ov.w; e.m = ov.m; e.x = e.lane * LANE; place(e, 0); continue; }
      if (!early && ++si % 9 === 7) { const mv = carAt(e.s, 7, false); grp.add(mv.m); e.m.parent.remove(e.m); e.type = 'mover'; e.lethal = false; e.lane = -1; e.x = 0; e.h = mv.h; e.d = mv.d; e.w = mv.w; e.ph = rng() * 6.28; e.period = 2.4; e.m = mv.m; place(e, .8); continue; }
      if (++si % 7 === 3) { const ov = carAt(e.s, 29); e.m.parent.remove(e.m); grp.add(ov.m); e.type = 'block'; e.lethal = !!ov.m.userData.lethal; e.h = ov.h; e.d = ov.d; e.w = ov.w; e.m = ov.m; e.x = e.lane * LANE; place(e, 0); } } }
  /* first-20% kinds (main 6:00 and 8:03): the allow-list only governs the pattern branch, so the padding, gate and
     variety passes still injected bars, walls, movers and electric gates into a level's opening fifth (measured: 3-5
     kinds against a target of 1-2). Every entity that reaches this point is normalised here instead of at one branch, so
     the count comes from the emitted set. A pit stays a pit, anything else becomes a single-lane block in the lane it
     already occupied. Deterministic: same seed, same result, and no obstacle changes lane. */
  for (const e of ents) { if (e.type === 'coin' || e.type === 'pu') continue; if (lvlProg(e.s) >= .2) continue;
    if (e.type === 'block' || e.type === 'pit') continue;
    const ov = carAt(e.s, 6);
    if (e.m && e.m.parent) e.m.parent.remove(e.m);
    if (e.m && e.m.userData.pool) { for (const ch of [...e.m.children]) e.m.remove(ch); putObs(e.m); }
    grp.add(ov.m); e.type = 'block'; e.lethal = !!ov.m.userData.lethal; e.h = ov.h; e.d = ov.d; e.w = ov.w; e.m = ov.m; e.x = e.lane * LANE; place(e, 0);
    gateStats.earlyKind = (gateStats.earlyKind || 0) + 1; }
  /* start gate (main 3:38): a player who never touches the screen died at 26 m, so the opening obstacle was in the starting lane.
     The first obstacle is now never in lane 0 and never full-width, and it sits at 45-55 m: 3-4 s at 14 m/s to read the game. */
  if (ci === 0) {
    for (let k = ents.length - 1; k >= 0; k--) { const e = ents[k]; if (e.type === 'coin' || e.type === 'pu') continue;
      if (e.s < 62 || (e.s < 62 && (e.type === 'wall' || e.type === 'bar' || e.type === 'mover'))) /* main 02:24: the launch from a standstill covers 60 m, so nothing may arrive inside it */ { if (e.m.parent) e.m.parent.remove(e.m); ents.splice(k, 1); gateStats.startGate = (gateStats.startGate || 0) + 1; } }
    for (const e of ents) if (!(e.type === 'coin' || e.type === 'pu') && e.lane === 0 && e.s < 60) { e.lane = -1; place(e, 0); gateStats.startLane = (gateStats.startLane || 0) + 1; }
    const near = ents.some(e => e.type !== 'coin' && e.type !== 'pu' && e.s >= 44 && e.s <= 56 && e.lane !== 0);
    if (!near) { const ov = carAt(50, 8, false); grp.add(ov.m); const e = { type: 'block', s: 50, lane: 1, h: ov.h, d: ov.d, w: ov.w, m: ov.m, lethal: false }; /* scripted opening car: never the red twin */ ents.push(e); place(e, 0); gateStats.startBlock = (gateStats.startBlock || 0) + 1; }
  }
  /* L1 lead-in: the very first thing the player meets must not be 140 m of empty road. If the first chunks produced no
     middle-lane obstacle between 70 and 118 m, one is placed at 95 m in the middle lane, so the opening reads as a game
     and not as a bug. Placed before the grounding pass so it gets the same drop-to-asphalt and contact disc as the rest. */
  if (ci * DS <= 95 && 95 < (ci + 1) * DS) {
    const has = entities.some(e => e.lane === 0 && e.s > 68 && e.s < 118 && !(e.type === 'coin' || e.type === 'pu')) || ents.some(e => e.lane === 0 && e.s > 68 && e.s < 118 && !(e.type === 'coin' || e.type === 'pu'));
    if (!has) { const ov = carAt(95, 9, false); grp.add(ov.m); const e = { type: 'block', s: 95, lane: 0, h: ov.h, d: ov.d, w: ov.w, m: ov.m, lethal: false }; /* scripted lead-in car: never the red twin */ ents.push(e); place(e, 0); gateStats.leadIn = (gateStats.leadIn || 0) + 1; }
  }
  /* final spacing gate (main 23:26: measured 53 spacing flags per 10 seeds): the density floor, the variety pass, the first-20%
     normalisation and the start/lead-in blocks all place obstacles AFTER the spacing gate, so a pair could end up 12 m apart where
     the speed needs 12.1. The same rule runs once more over the final set, so nothing placed late can bypass it. Removal only ever
     opens the road; the density floor already ran, so what this can cost is at most one obstacle out of a cluster. */
  { const sp = ents.filter(e => !(e.type === 'coin' || e.type === 'pu')).sort((a, b) => a.s - b.s); let prevS = prevChunkKeptS;
    for (const e of sp) { const need = speedAt(e.s) * reactAt(e.s); if (e.s - prevS < need) { gateStats.lateSpacing = (gateStats.lateSpacing || 0) + 1;
        if (e.m.parent) e.m.parent.remove(e.m); if (e.m.userData.pool) { for (const ch of [...e.m.children]) e.m.remove(ch); putObs(e.m); } const k = ents.indexOf(e); if (k >= 0) ents.splice(k, 1); continue; }
      prevS = e.s; }
    prevChunkKeptS = prevS; }
  /* main 05:50 (the walls: a jump-required obstacle could be followed by a bar inside the player's own jump arc). The jump is
     v0 10.526316 / g 27.700831: apex 2.00 m at 0.38 s, and the player is above a bar's 1.35 m kill band from 0.163 s to
     0.60 s after takeoff. A bar arriving inside that window after something that must be jumped is unwinnable, so it is
     removed here - after every pass that can place a bar - and the count is left on the page as window.__trapGate so the
     sweep can read it instead of guessing. */
  { const jumpers = ents.filter(e => e.type === 'wall' || (e.type === 'block' && e.h >= 1.0));
    let removed = 0;
    for (const b of ents.filter(e => e.type === 'bar')) {
      let trap = false;
      for (const j of jumpers) { if (b.s <= j.s) continue; const dt = (b.s - j.s) / speedAt(b.s); if (dt >= .163 && dt <= .65) { trap = true; break; } }
      if (!trap) continue;
      if (b.m && b.m.parent) b.m.parent.remove(b.m); if (b.m && b.m.userData.pool) { for (const ch of [...b.m.children]) b.m.remove(ch); putObs(b.m); }
      const k = ents.indexOf(b); if (k >= 0) ents.splice(k, 1); removed++;
    }
    let left = 0; for (const b of ents.filter(e => e.type === 'bar')) for (const j of jumpers) { if (b.s <= j.s) continue; const dt = (b.s - j.s) / speedAt(b.s); if (dt >= .163 && dt <= .65) { left++; break; } }
    window.__spd = SPD;
    if (!window.__entSeen) window.__entSeen = new Set();
    for (const e of ents) { const c = (e.m && e.m.children && e.m.children[0] && e.m.children[0].material && e.m.children[0].material.color) ? e.m.children[0].material.color.getHexString() : ''; window.__entSeen.add(e.type + '|' + Math.round(e.s) + '|' + (e.lethal ? 1 : 0) + '|' + c); }
    if (!window.__barS) window.__barS = [];
    for (const b of ents) if (b.type === 'bar') window.__barS.push(Math.round(b.s * 10) / 10);
    const prev = window.__trapGate || { removed: 0, left: 0, checked: 0 };
    window.__trapGate = { removed: prev.removed + removed, left, checked: jumpers.length, at: Math.round(startS) }; }
  /* 03:40 (main 03:13, the 499 vs 743 m inconsistency): the damage code is already one path - `crash()` for a lethal
     entity, otherwise one heart and 1.15 s of invulnerability, and the run ends at three hearts. So the inconsistency was
     never the damage model: the bar at 499 m still carried lethal=1 from an earlier conversion pass, and a lethal hit
     ends the run outright while costing no heart. A bar, pit, electric field or mover is never the player's red colour,
     so none of them may be lethal; only the red car twin is. Cleared here, after every conversion pass, so a future
     conversion cannot reintroduce it. Blocks and walls are left alone: a red car legitimately becomes one of those. */
  for (const e of ents) if (e.lethal && (e.type === 'bar' || e.type === 'pit' || e.type === 'elec' || e.type === 'mover')) { e.lethal = false; gateStats.lethalCleared = (gateStats.lethalCleared || 0) + 1; }
  /* cars move on the road, and their lights cycle (owner rule: high beam / waiting / ordinary / off). A deterministic third
     of the cars get their own speed - some oncoming, some slower traffic the rider catches up with - and every car carries a
     headlight pool on the deck whose brightness walks the four states on its own phase. */
  { const beamTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(210,240,255,0)'); gr.addColorStop(.55, 'rgba(210,240,255,.30)'); gr.addColorStop(1, 'rgba(240,250,255,.55)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(22, 0); g.lineTo(42, 0); g.lineTo(64, 128); g.lineTo(0, 128); g.closePath(); g.fill();
      return new THREE.CanvasTexture(c); })();
    for (const e of ents) { if (e.type !== 'block' && e.type !== 'mover') continue; if (!e.m || !e.m.parent) continue;
      const h = hash01(e.s * 3.1 + 7.7);
      if (h < .32) e.v = 2 + h * 40; /* same-direction traffic the rider catches up with. Oncoming cars would shorten the reaction time the spacing gates were measured against, so they are deliberately not in yet */
      const bm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 4.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
      bm.position.set(0, .035, -3.4); bm.renderOrder = 2; bm.frustumCulled = false; e.m.add(bm);
      e.beam = bm; e.beamPh = h * 6.283; } }
  /* 03:30: moved here, after the final spacing gate and the L1 lead-in, because both place obstacles AFTER the
     point this pass used to run at - which is why L3 still measured 41 m against a 47.4 m rule. BAR SPACING RULE, per level, derived from that level's own top speed.
     A bar is answered by a slide (0.7 s) that cannot restart for 0.1 s, so one cycle is 0.8 s = 49.6 m at L5's 62 m/s.
     Bars at 934/973/1014/1053 m were 39-41 m apart, i.e. 0.63 s, so the second bar always landed on the cooldown and no
     input could clear two in a row. The rule: the next bar must not arrive before a full slide cycle at the level's top
     speed, with 1.15 of margin (L5 57.0 m, L6 66.7 m, L4 47.4, L3 39.6, L2 32.7, L1 26.7). It DROPS the offending bar
     rather than moving it - fewer obstacles is safe, and the bars that remain keep their shape, so a full-width bar is
     never made dodgeable sideways and the slide is never shortened. lastBarS carries across chunks so the gap holds at
     chunk boundaries; it is cleared at the start of a track (ci === 0). */
  {
    const cycle = GameConfig.slideDuration + GameConfig.slideCooldown, barGap = cycle * SPD[L][1] * 1.15;
    lastBarS = ci > 0 && barLastOfChunk.has(ci - 1) ? barLastOfChunk.get(ci - 1) : null; /* per chunk index, not a running global: a chunk is rebuilt many times as the run advances, and a running global compared a bar with itself on every rebuild and dropped it */
    const bars = ents.filter(e => e.type === 'bar').sort((a, b) => a.s - b.s);
    /* 03:37: chunks are NOT built in order, so a chunk built before its predecessor had no previous-bar value and kept a
       bar 41 m from one that was placed later (measured: 4722 and 4763 on L3). Every other chunk's last bar is therefore
       checked too, in both directions; the cost is dropping the current chunk's bar, never moving one. */
    const otherLast = [...barLastOfChunk].filter(([k]) => k !== ci).map(([, v]) => v).filter(v => v != null);
    for (const e of bars) {
      const nearOther = otherLast.some(o => Math.abs(o - e.s) < barGap);
      if (nearOther || (lastBarS != null && e.s - lastBarS < barGap)) { if (e.m && e.m.parent) e.m.parent.remove(e.m); e.dead = 1; gateStats.barGapDrop = (gateStats.barGapDrop || 0) + 1; if (barLog.length < 4000) barLog.push({ ci, s: +e.s.toFixed(1), verdict: 'drop', prev: lastBarS }); continue; }
      if (barLog.length < 4000) barLog.push({ ci, s: +e.s.toFixed(1), verdict: 'keep', prev: lastBarS });
      lastBarS = e.s;
    }
    for (let k = ents.length - 1; k >= 0; k--) if (ents[k].dead) ents.splice(k, 1);
    barLastOfChunk.set(ci, lastBarS);
    window.__barGap = barGap; window.__barLog = barLog;
  }
  /* grounding: every obstacle is dropped onto the road by a downward raycast, then a contact disc is drawn at the exact
     contact point the ray returned (not at a fixed offset), so nothing can read as floating. One merged mesh per chunk,
     so the whole set costs a single draw call. */
  { const _rc = new THREE.Raycaster(); _rc.far = 9; const _dn = new THREE.Vector3(0, -1, 0); const _org = new THREE.Vector3();
    const list = [], gstats = [];
    for (const e of ents) { if (e.type === 'coin' || e.type === 'pu' || !e.m.parent) continue;
      e.m.updateMatrixWorld(true);
      /* position guard: the mesh must sit where the collision says it sits. A recycled or re-placed mesh that drifted
         more than 5 cm from its logical point is snapped back and counted, so no obstacle can be visible somewhere the
         player cannot hit it (or hit the player from a place it is not drawn). */
      { const f0 = sample(e.s), lx = (e.x !== undefined ? e.x : e.lane * LANE), want = f0.p.clone().addScaledVector(f0.R, lx);
        const dxz = Math.hypot(e.m.position.x - want.x, e.m.position.z - want.z);
        if (dxz > .05) { gateStats.posFixed = (gateStats.posFixed || 0) + 1; e.m.position.x = want.x; e.m.position.z = want.z; if (e.baseP) { e.baseP.x = want.x; e.baseP.z = want.z; } e.m.updateMatrixWorld(true); } }
      if (e.type !== 'mover') { e.lp = { x: e.m.position.x, z: e.m.position.z }; e.grp = grp; e.gp0 = { x: grp.position.x, z: grp.position.z }; } /* snap target plus the chunk frame it was built in */
      const bb = new THREE.Box3().setFromObject(e.m); const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
      _org.set(cx, bb.max.y + .6, cz); _rc.set(_org, _dn);
      road.updateMatrixWorld(true); const _sd = road.material.side; road.material.side = THREE.DoubleSide; const hit = _rc.intersectObject(road, false)[0]; road.material.side = _sd; /* the road strip is single-sided: a downward ray used to miss most triangles (measured 30 of 34 misses) */
      const before = +((bb.min.y - (hit ? hit.point.y : bb.min.y)) * 100).toFixed(1);
      /* height comes from the track spline itself (the road surface at this s and lane), not from a raycast: the ray missed most triangles. place() already put the origin on that surface, so only the 4 mm lift is applied. */
      let gy; { const rp = rowPos(e.s, (e.x !== undefined ? e.x : e.lane * LANE), 0).p; gy = rp.y; const dy = gy + .004 - e.m.position.y; e.m.position.y += dy; if (e.baseP) e.baseP.y += dy; e.m.updateMatrixWorld(true); gateStats.groundDy = Math.max(gateStats.groundDy || 0, Math.abs(dy)); }
      e.groundY = gy;
      /* one tight disc per hazard, sized on DEPTH only: a disc scaled to the width of a three-cone row reads as a puddle, not a shadow */
      const rad = Math.max(.75, Math.min(1.3, (bb.max.z - bb.min.z) * .7 + .3));
      list.push({ x: cx, y: gy + .022, z: cz, r: rad, rx: Math.max(.7, Math.min(1.9, (bb.max.x - bb.min.x) * .62 + .3)) });
      gstats.push({ t: e.type, hit: !!hit, beforeCm: before, h: e.h || null, s: +e.s.toFixed(1) });
    }
    if (typeof window !== 'undefined') (window.__groundStats = window.__groundStats || []).push(...gstats);
    if (false && list.length) { /* owner 05:47 «لازم تشيلي اي ظل من اللعبه»: no contact shadows anywhere - the dark discs under the obstacles were the soft dark ovals on the road */ const dg = new THREE.CircleGeometry(1, 16); dg.rotateX(-Math.PI / 2); const im2 = new THREE.InstancedMesh(dg, contactMat, list.length); im2.frustumCulled = false; const m4 = new THREE.Matrix4();
      list.forEach((r, i) => { m4.makeScale(r.rx || r.r, 1, r.r); m4.setPosition(r.x, r.y, r.z); im2.setMatrixAt(i, m4); }); im2.instanceMatrix.needsUpdate = true;
      /* owner 01:48: no shadow under anything. The per-hazard contact discs are no longer added to the group; the geometry is
         still built so the disc size maths above keeps its place in the pass, but nothing is drawn on the road. */
      if (typeof window !== 'undefined') (window.__shadowDropped = (window.__shadowDropped || 0) + list.length); } }
  /* slide flag: every entity that carries the sign's userData.high is a slide obstacle, whatever branch built it. Set in one place
     here instead of at nine creation sites, so the guard's exemption can never be missed by a new branch. */
  for (const e of ents) if (e.type === 'block' && e.m && e.m.userData && e.m.userData.high) e.slide = 1;
  /* coin envelope (main 23:26): a coin may never sit inside an obstacle volume. Every coin that reaches this point is tested against
     this chunk's final obstacle set plus the tail of the previous chunk, with the guard's own predicate (coinHitsObstacle). Offending
     coins are DROPPED, never moved: a moved coin can land in another obstacle or outside the reachable lane. */
  { const obsNow = ents.filter(e => !(e.type === 'coin' || e.type === 'pu')).concat(prevObsTail);
    for (let k = ents.length - 1; k >= 0; k--) { const e = ents[k]; if (e.type !== 'coin') continue;
      let why = null; for (const o of obsNow) { why = coinHitsObstacle(e, o); if (why) break; }
      if (why) { gateStats.coinsDropped = (gateStats.coinsDropped || 0) + 1; ents.splice(k, 1); } }
    /* coin overlap: two passes can land coins on the same spot (a line and the 10 m stream, an arc and a line), which reads as one
       coin on screen and two in the wallet. Same rule as the guard: closer than 1.0 m in (s, lane*2.4) means the later one goes. */
    { const cs2 = ents.filter(e => e.type === 'coin').sort((a, b) => a.s - b.s);
      for (let i = 0; i < cs2.length; i++) { const a = cs2[i]; if (a.dead) continue;
        for (let j = i + 1; j < cs2.length && cs2[j].s - a.s < 1.2; j++) { const b = cs2[j]; if (b.dead) continue; if (Math.hypot(a.s - b.s, (a.lane - b.lane) * 2.4) < 1.0) { b.dead = 1; gateStats.coinsDropped = (gateStats.coinsDropped || 0) + 1; const k = ents.indexOf(b); if (k >= 0) ents.splice(k, 1); } } } }
    prevObsTail = obsNow.filter(o => o.s > startS + CHUNK * DS - 8).map(o => ({ type: o.type, s: o.s, lane: o.lane, d: o.d, h: o.h, slide: o.slide })); }
  const cs = ents.filter(e => e.type === 'coin'); let im = null;
  let rs = null;
  if (cs.length) { im = new THREE.InstancedMesh(coinGeo, coinMat, cs.length); im.frustumCulled = false; cs.forEach((e, i) => { e.i = i; e.q = e.m.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.16, 0, i % 2 ? .22 : -.22))); e.p = e.m.position.clone(); e.fq = e.m.quaternion.clone(); }); /* each coin leans a little, so the line reads as a row of coins, not pancakes */
    rs = new THREE.InstancedMesh(streakGeo, streakMat, cs.length); rs.frustumCulled = false; rs.renderOrder = 2; grp.add(rs); grp.add(im); }
  if (collected) collected.push(...ents);
  entities.push(...ents);
  /* dress pass (main 13:3x): the shape deck is dealt HERE, to the cars that actually survive every gate, not to every car
     the passes proposed. A car removed by the sight, spacing, density or grace gate, or turned into a pit, a bar or a mover by
     the variety pass, used to eat a deck entry whose shape was then never seen - which is why a full six-level run saw only 50
     of the 70. Dealing to the survivors makes one deck exactly seventy cars on the road, so all seventy are reachable in one
     run by construction, and the order is still a pure shuffle that no level, chunk or distance can bias. */
  { const surv = ents.filter(e => e.type === 'block' && e.m && e.m.parent && e.m.userData && e.m.userData.fam).sort((a, b) => a.s - b.s);
    for (const e of surv) { const red = !!e.m.userData.red, ov = carAt(e.s, 11, red);
      e.m.parent.remove(e.m); grp.add(ov.m); e.m = ov.m; e.h = ov.h; e.d = ov.d; e.w = ov.w; e.lethal = !!ov.m.userData.lethal; place(e, 0); gateStats.dressed = (gateStats.dressed || 0) + 1; } }
  chunks.push({ ci, grp, ents, im, cs, rs, gants });
}
function disposeGrp(grp) { grp.traverse(o => { if (o.geometry && o.geometry !== coinGeo && o.geometry !== boxGeo && o.geometry !== cylGeo) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
/* road shapes in the levels (main 8:57): the interface alone is not the work. Four shapes are placed on the generated
   track, each in a different level, at the straightest metre near the planned point so the shape's own centreline does
   not fight the generator's curve. Everything is static world geometry, placed once per run, deterministic. */
const SHAPE_PLAN = [
  { lv: 0, name: 'split', at: 120, note: 'fork with a raised island' },
  { lv: 1, name: 'tunnel', at: 150, note: 'roofed section with lamps' },
  { lv: 2, name: 'pinch', at: 140, note: 'kerbed funnel' },
  { lv: 3, name: 'sweeper', at: 150, note: 'banked section with edge rails' },
  { lv: 4, name: 'elevated', at: 170, note: 'viaduct with parapets and pillars' }
];
const placedShapes = new Set();
function placeLevelShapes() {
  for (const plan of SHAPE_PLAN) {
    const key = plan.lv + ':' + plan.name;
    if (placedShapes.has(key)) continue;
    const a = LV[plan.lv], b = plan.lv < 5 ? LV[plan.lv + 1] : 15000;
    if (builtTo * CHUNK * DS < a + plan.at + 380) continue;   /* wait until the track exists that far */
    let best = null;
    for (let s = a + plan.at - 90; s <= a + plan.at + 90; s += 2) {
      if (s <= a + 60 || s >= b - 60) continue;
      const f = sample(s);
      const k = Math.abs(f.k || 0), pitch = Math.abs(f.pitch || 0);
      const score = k * 1000 + pitch * 100;
      if (!best || score < best.score) best = { s, score, f };
    }
    if (!best) { placedShapes.add(key); continue; }
    try {
      const sp = speedAt(best.s);
      const shape = buildShape(plan.name, { startS: best.s, speed: sp, frames: (ss) => sample(ss) });
      placeShape(shape, best.f, 0);
      shape.group.position.y += .03;   /* 3 cm over the asphalt: the ribbon never z-fights the generated road */
      world.add(shape.group);
      placedShapes.add(key);
      (window.__placedShapes = window.__placedShapes || []).push({ level: plan.lv + 1, name: plan.name, s: Math.round(best.s), len: Math.round(shape.length), radius: shape.requiredRadius, clamped: shape.clamped, speed: +sp.toFixed(1), note: plan.note });
    } catch (e) { placedShapes.add(key); (window.__shapeErr = window.__shapeErr || []).push(plan.name + ': ' + e.message); }
  }
}

/* 03:45 (main 03:31): the bar-spacing rule as a final invariant over the LIVE entity list, once per ensureTrack, not
   inside the chunk builder. The chunk-builder version ran before the L1 lead-in and before later placement passes, so a
   bar could still be placed 41 m after another (measured on L3 at 4722/4763, which never appeared in that pass's log at
   all). This one cannot be bypassed: any bar already in play is checked against its neighbour, and a violating bar is
   DROPPED - never moved, never made dodgeable - so the rule can only ever open the road. Idempotent: a bar removed here
   is removed from `entities`, and the chunk that owns it is not rebuilt until the next run. */
function enforceBarSpacing() {
  if (!entities || entities.length < 2) return;
  const bars = entities.filter(e => e.type === 'bar').sort((a, b) => a.s - b.s);
  if (bars.length < 2) return;
  const cycle = GameConfig.slideDuration + GameConfig.slideCooldown;
  let prev = null; const kill = new Set();
  for (const e of bars) {
    const rule = cycle * SPD[levelAt(e.s)][1] * 1.15;
    if (prev != null && e.s - prev < rule) kill.add(e); else prev = e.s;
  }
  if (!kill.size) return;
  for (const e of kill) { if (e.m && e.m.parent) e.m.parent.remove(e.m); gateStats.barGapDrop = (gateStats.barGapDrop || 0) + 1; if (barLog.length < 4000) barLog.push({ ci: -1, s: +e.s.toFixed(1), verdict: 'drop-live' }); }
  entities = entities.filter(e => !kill.has(e));
}
function ensureTrack(s, budget = 99) {
  while (pts.length * DS < s + AHEAD + CHUNK * DS) stepTrack();
  while ((builtTo + 1) * CHUNK * DS <= s + AHEAD && budget-- > 0) { buildChunk(builtTo); builtTo++; }
  enforceBarSpacing();
  placeLevelShapes();
  while (chunks.length && (chunks[0].ci + 1) * CHUNK * DS < s - 40) {
    const c = chunks.shift(); world.remove(c.grp); const dead = new Set(c.ents); release(c); disposeGrp(c.grp); /* release() empties c.ents, so the dead set is taken first: stale entities used to stay in the list and fight over recycled meshes */
    entities = entities.filter(e => !dead.has(e));
  }
}

// ---------- player
const player = new THREE.Group(); scene.add(player);
const BODY_S = 1.09; /* fallback rider scale, matched to the real model */
const body = new THREE.Group(); body.scale.setScalar(BODY_S); body.position.set(0, 0.028, -0.042); /* matched to the model: its feet sat 2.8 cm higher and 4.2 cm further forward than the fallback's */ /* the fallback rider measured 8-9% shorter than the real model (screen fraction 0.152 vs 0.173 normalised for camera distance), so the swap made the rider grow. Scaled to match: the model is the reference look. */ player.add(body);
const suit = new THREE.MeshStandardMaterial({ color: 0xff8a2a, roughness: .45, metalness: .25, emissive: 0xffa23a, emissiveIntensity: .5 }); /* self-lit so the player reads against dark night road (feel-numbers item 13) */
const dark = new THREE.MeshStandardMaterial({ color: 0x22222e, roughness: .4, metalness: .5, emissive: 0x1b3550, emissiveIntensity: .45 });
const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.3, .5, 6, 14), suit); torso.position.y = 1.05; body.add(torso);
const head = new THREE.Mesh(new THREE.SphereGeometry(.27, 20, 16), dark); head.position.y = 1.7; body.add(head);
const visor = new THREE.Mesh(new THREE.BoxGeometry(.42, .12, .2), new THREE.MeshStandardMaterial({ color: 0x4aa8ff, emissive: 0x4aa8ff, emissiveIntensity: 2.2 })); visor.position.set(0, 1.72, -.18); body.add(visor);
const pack = new THREE.Mesh(new THREE.BoxGeometry(.4, .5, .22), dark); pack.position.set(0, 1.1, .3); body.add(pack);
const legs = [-1, 1].map(sd => { const l = new THREE.Group(); l.position.set(sd * .14, .72, 0); const m = new THREE.Mesh(new THREE.CapsuleGeometry(.1, .42, 4, 8), dark); m.position.y = -.28; l.add(m); body.add(l); return l; });
const arms = [-1, 1].map(sd => { const l = new THREE.Group(); l.position.set(sd * .38, 1.35, 0); const m = new THREE.Mesh(new THREE.CapsuleGeometry(.08, .36, 4, 8), suit); m.position.y = -.24; l.add(m); body.add(l); return l; });
const rimMat = new THREE.MeshBasicMaterial({ color: 0x0a0810, side: THREE.BackSide });
for (const m of [torso, head, visor, pack, ...legs.map(l => l.children[0]), ...arms.map(l => l.children[0])]) { const o = new THREE.Mesh(m.geometry, rimMat); o.scale.setScalar(1.22); m.add(o); }
/* key light and the orange glow are gone for good (they painted a disc on the asphalt). Rim light only, layer 1. */
const RIDER_SCALE = 1.47, DECK_TOP = .156 / RIDER_SCALE, MODEL_BYTES = 13316320;
/* main 01:31 (owner: keep the swap to one change): the player mesh is this one file. Drop a new rigged GLB at
   public/models/player.glb and nothing else in the build has to change - the loader, the material rig, the scale,
   the feet-on-road calibration and the clip picker all work off whatever is in it. */
const RUN_REF_SPEED = 14; /* main 02:45: the ground speed the authored run cycle was shot at. The cycle's rate is now a
   continuous function of ground speed (S.speed / RUN_REF_SPEED) with no threshold and no step, so the legs follow the
   speed from the first frame of the acceleration ramp instead of sliding at a fixed cadence. The two-cycle jog/sprint
   blend is the long half and waits for the character agent's file; this is the driver it will plug into. */
const PLAYER_MODEL = './models/player.glb', PLAYER_CLIP = /run/i, PLAYER_FALLBACK_CLIP = /walk|idle/i;
const avatar = new THREE.Group(); avatar.scale.setScalar(RIDER_SCALE); player.add(avatar);
const boardMat = new THREE.MeshStandardMaterial({ color: 0x8a8f9c, roughness: .5, metalness: .2 });
const board = (() => { /* main 01:24: her board (src/rider/board.js, the same file the poses page uses). Deck top at
  local y = 0, wheels at -0.105, long axis Z. The deck constants the rig solves against and the board the player sees
  are now the same object by construction. */
  const G = createBoard();
  G.scale.setScalar(RIDER_SCALE);
  G.position.y = BDECK.WHEEL_DROP;   /* avatar-local: the deck top (board local y=0) lands at 0.105*RIDER_SCALE in world */
  avatar.add(G); return G; })();
body.visible = false; /* the fallback rider is never shown in play: the real model gates the start */
const rimLight = new THREE.PointLight(0xff2a1a, 2.2, 4.2, 2); /* main 13:15: at 6 the red rim light painted a contour the whole way round a near-black body, which is the wireframe main is seeing; 2.2 keeps the edge that separates him from the asphalt */ rimLight.position.set(-.35, 2.15, -1.25); rimLight.layers.set(1); player.add(rimLight);
/* main 00:05: a narrow warm key from behind and above, so the silhouette edge is lit on EVERY level and the rider separates from
   whatever is behind him. Layer 1 keeps it off the road and the city, so it cannot brighten the asphalt or wash the level out. */
const rimKey = new THREE.SpotLight(0xff2a1a, 0, 4.5, .55, .5, 1.6); rimKey.position.set(.5, 2.35, -1.45); rimKey.target.position.set(0, .95, .2); rimKey.layers.set(1); player.add(rimKey); player.add(rimKey.target); /* the rim light sat in FRONT of the rider (z +1.0), which flattened him into a dark blob. Behind and above, it lights the shoulder and helmet edge that faces away from the camera, so the silhouette separates from the asphalt (main 4:16) */
const _qHead = new THREE.Quaternion(), _yAxis = new THREE.Vector3(0, 1, 0);
const _qRide = new THREE.Quaternion(), _eRide = new THREE.Euler(), _qRideT = new THREE.Quaternion();
/* main 04:38 (from main's verdict on the live slide): pitch him further back and drop the hips further so the silhouette alone says slide from the play camera, and park the run clip so the legs are held. */
/* main 05:36: the slide is a low crouch-slide built in WORLD directions, not one guessed pitch. Negative pitch rolled
   his face into the road (measured: face axis -0.96 y), so the body is now pitched back only enough to keep the back to
   the camera, the head is lifted, the hips are held near the road, and both legs are aimed forward with the knees turned
   out. Nothing is scaled: he keeps his size and simply gets low. */
const SLIDE_TUNE = { pitch: .70, hips: .34, clipT: .34, splay: 1.6, thighDeg: 15, shinDeg: 5, neck: .45 };
const _qAim = new THREE.Quaternion(), _vAim = new THREE.Vector3(), _vAimY = new THREE.Vector3(0, 1, 0), _vHip = new THREE.Vector3();
let slideBones = null;
const aimBone = (bone, dir, sign) => { if (!bone || !bone.parent) return; bone.parent.getWorldQuaternion(_qAim);
  _vAim.set(dir[0], dir[1], dir[2]).normalize().applyQuaternion(_qAim.invert());
  _vAimY.set(0, sign, 0); bone.quaternion.setFromUnitVectors(_vAimY, _vAim); };
const boneSign = (bone, child) => { if (!bone || !child) return 1; const e = bone.matrixWorld.elements, c = child.matrixWorld.elements;
  const y = [e[4], e[5], e[6]], seg = [c[12] - e[12], c[13] - e[13], c[14] - e[14]];
  return (y[0] * seg[0] + y[1] * seg[1] + y[2] * seg[2]) >= 0 ? 1 : -1; };
/* main 07:32: from the chase camera the arms read as a stance, not a run - elbows flared out and fists parked at the waist.
   After the Run clip has been evaluated, each upper arm's sagittal angle is set from the OPPOSITE leg so the arms pump in
   counter-phase with the stride, the elbow is brought in toward the ribs, and the elbow fold is kept but opened a little so
   the hand rides up to chest height at the front of the swing. The slide keeps its own authored arm pose: S.slide > 0 skips
   this entirely, so the slide arms are untouched. */
const ARM_RUN = { adduct: .38, ratio: 1.20, bias: .25, elbow: 1.30, open: .10 };
let runArmBones = null;
const _armP0 = new THREE.Vector3(), _armP1 = new THREE.Vector3(), _armP2 = new THREE.Vector3(), _armP3 = new THREE.Vector3();
const _armQ = new THREE.Quaternion(), _armQp = new THREE.Quaternion(), _armQd = new THREE.Quaternion();
const _armAx = new THREE.Vector3(), _armAxX = new THREE.Vector3(1, 0, 0), _armAxZ = new THREE.Vector3(0, 0, 1);
const armLoc = (bone, root, out) => { bone.getWorldPosition(out); root.worldToLocal(out); return out; };
function armRot(bone, axisLocal, angle, root) {
  if (!angle || !bone || !bone.parent) return;
  _armAx.copy(axisLocal).applyQuaternion(root.getWorldQuaternion(_armQ)).normalize();
  bone.parent.getWorldQuaternion(_armQp).invert();
  _armAx.applyQuaternion(_armQp).normalize();
  _armQd.setFromAxisAngle(_armAx, angle);
  bone.quaternion.premultiply(_armQd);
  bone.updateMatrixWorld(true);
}
function runArmPose(root) {
  if (!root) return;
  if (!runArmBones) {
    const B = {}; root.traverse(o => { if (o.isBone) B[o.name.replace(/^mixamorig/, '')] = o; });
    if (!B.LeftArm || !B.RightArm || !B.LeftForeArm || !B.RightForeArm || !B.LeftHand || !B.RightHand || !B.LeftUpLeg || !B.LeftLeg || !B.RightUpLeg || !B.RightLeg) return;
    runArmBones = { sides: [
      { arm: B.LeftArm, fore: B.LeftForeArm, hand: B.LeftHand, leg: B.RightUpLeg, knee: B.RightLeg, sgn: -1 },
      { arm: B.RightArm, fore: B.RightForeArm, hand: B.RightHand, leg: B.LeftUpLeg, knee: B.LeftLeg, sgn: 1 } ] };
  }
  root.updateMatrixWorld(true);
  const A = ARM_RUN;
  const sag = (a, b) => Math.atan2(b.z - a.z, -(b.y - a.y));
  for (const s of runArmBones.sides) {
    armLoc(s.leg, root, _armP3); armLoc(s.knee, root, _armP1);
    const legAngle = sag(_armP3, _armP1);
    const behind = Math.max(0, -(A.ratio * legAngle + A.bias));
    armRot(s.arm, _armAxZ, s.sgn * (A.adduct - A.open * behind), root);
    armLoc(s.arm, root, _armP0); armLoc(s.fore, root, _armP1);
    armRot(s.arm, _armAxX, -(A.ratio * legAngle + A.bias - sag(_armP0, _armP1)), root);
    armLoc(s.arm, root, _armP0); armLoc(s.fore, root, _armP1); armLoc(s.hand, root, _armP2);
    const tArm = sag(_armP0, _armP1), fNow = sag(_armP1, _armP2);
    armRot(s.fore, _armAxX, -((tArm - A.elbow * (tArm - fNow)) - fNow), root);
  }
}
const LEAN_MAX = .33, SLIDE_PITCH = .9, HEAD_YAW = 0.42; /* the body rides sideways (a skate stance); the head turns back toward the run direction */ const _qBB = new THREE.Quaternion(), _eBB = new THREE.Euler(); let headBone = null, jumpAct = null, idleAct = null, airState = false, charMixer = null, charLean = null, riderReady = false, riderFail = null, riderPct = 0;
let deckRelock = 0;
/* two-step lock: zero the offset, measure, then apply. Measuring with a stale offset still in place is what put the
   feet under the road. */
/* the lowest vertex of a SKINNED mesh in world space. Box3.setFromObject reads the bind pose and never sees the
   animation, which is why the old lock was off by 29 cm: the feet were measured standing straight. */
function lowestSkinnedY(m) {
  let low = Infinity; const v = new THREE.Vector3();
  m.traverse(o => {
    if (!o.isMesh) return;
    if (o.isSkinnedMesh && typeof o.computeBoundingBox === 'function') {
      o.computeBoundingBox(); const bb = o.boundingBox; if (!bb) return;
      for (const cx of [bb.min.x, bb.max.x]) for (const cz of [bb.min.z, bb.max.z]) { v.set(cx, bb.min.y, cz); o.localToWorld(v); if (v.y < low) low = v.y; }
    } else { const b = new THREE.Box3().setFromObject(o); if (b.min.y < low) low = b.min.y; }
  });
  return low;
}
function lockFeetToDeck() {
  const m = window.__avatarModel;
  if (!m || !charLean) return null;
  const prevY = charLean.position.y;
  charLean.position.y = 0; avatar.updateMatrixWorld(true);
  const lowW = lowestSkinnedY(m);
  const baseW = avatar.getWorldPosition(new THREE.Vector3()).y;
  charLean.position.y = DECK_TOP - (lowW - baseW) / RIDER_SCALE + .011 / RIDER_SCALE;
  avatar.updateMatrixWorld(true);
  window.__deckLock = { prevY: +prevY.toFixed(4), newY: +charLean.position.y.toFixed(4), lowW: +lowW.toFixed(4), baseW: +baseW.toFixed(4),
    gapBefore: +(lowW - (baseW + DECK_TOP * RIDER_SCALE)).toFixed(4), gapAfter: +(lowestSkinnedY(m) - (baseW + DECK_TOP * RIDER_SCALE)).toFixed(4) };
  return window.__deckLock;
}
window.__lockFeet = lockFeetToDeck;
function onRiderModel(gltf) {
  const m = gltf.scene;
  const b0 = new THREE.Box3().setFromObject(m); const h0 = b0.max.y - b0.min.y;
  const k = 1.62 / h0;                                    /* the on-screen size the game already had */
  /* THE STACKING BUG (main 01:25): the rig works in model metres, where one board metre is 1/k model units. Passing a
     deck height measured in world or board metres made the deck plane sit 7.5 cm too high inside the rig, so the IK
     bent the knees to reach it and the approved upright ride pose came out as a deep crouch. Her contract is used
     directly now: deck top 0.105 above the wheel contact points, board 0.80 long, 0.20 wide. */
  const deckTopModel = BDECK.WHEEL_DROP / k;
  const R = buildRider(gltf, { deckTop: deckTopModel, boardUnit: k });
  const deckTopWorld = BDECK.WHEEL_DROP * RIDER_SCALE;
  const bsz = new THREE.Box3().setFromObject(board).getSize(new THREE.Vector3());
  window.__deckWorld = { top: +deckTopWorld.toFixed(4), model: +deckTopModel.toFixed(4), boardWorld: [+bsz.x.toFixed(3), +bsz.y.toFixed(3), +bsz.z.toFixed(3)] };
  window.__rig = R;
  /* her frame: board long axis Z (nose -Z), chest faces +X. The game's travel axis is -Z, so the rig needs NO extra yaw:
     the board lies along travel and the chest faces the side of the road, which is the skateboarding arrangement she asked for. */
  /* main 00:57 (owner, from his recording): the runner was facing the camera - his face and the front of his body toward the
     screen the whole way, like jogging backwards. man.glb is authored facing +Z and the camera sits behind at +Z, so the rig is
     yawed 180 degrees: back to the camera, facing -Z, the direction of travel. The run clip is baked facing the model's own
     forward, so rotating the rig turns stride and body together. Scale, position, red rim, shadow pool and the clip are untouched. */
  const rigRoot = new THREE.Group(); rigRoot.scale.setScalar(k); rigRoot.rotation.y = 0; /* man.glb fallback path, same correction as the live rig below */ rigRoot.add(R.rig);
  /* her rig measures the sole against the deck plane it solves; on this build the lowest sole point lands a fixed
     distance above that plane, so the whole rig drops by exactly that measured gap (ride pose, both feet). */
  const gRide = R.gaps.ride, gapCorr = Math.min(gRide.L.gapMin, gRide.R.gapMin) / 1000;
  rigRoot.position.y = -k * gapCorr;
  charLean = new THREE.Group(); charLean.add(rigRoot); avatar.add(charLean); window.__rigRoot = rigRoot; window.__charLean = charLean;
  /* owner 01:57: the red edge is now a real silhouette, not an angle term. A back-faced copy of every skinned mesh, inflated
     along its own normals and drawn behind the body, so only the outline is visible: constant thickness all the way round,
     nothing inside the silhouette, and it follows the run cycle because it is bound to the same skeleton. */
  const SHELL_ON = false; /* 02:20: the shell reads as a faint blotchy edge, not a line. The edge is drawn by the screen-space outline pass instead; the shell stays in the file, switched off. */
  if (SHELL_ON) { const SHELL = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: 0xff2a1a, emissiveIntensity: 2.6, side: THREE.BackSide, depthWrite: false, transparent: true, opacity: 1.0, toneMapped: false, fog: false });
    SHELL.onBeforeCompile = (sh) => { sh.uniforms.uThick = { value: .075 };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uThick;')
        .replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  transformed += objectNormal * uThick;'); };
    const src = []; if (SHELL_ON) m.traverse(o => { if (o.isSkinnedMesh || o.isMesh) src.push(o); });
    for (const o of src) { const c = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, SHELL) : new THREE.Mesh(o.geometry, SHELL);
      if (o.isSkinnedMesh) { c.bind(o.skeleton, o.bindMatrix); c.bindMode = o.bindMode; }
      c.frustumCulled = false; c.renderOrder = 5; o.parent.add(c); }
    window.__shellCount = src.length; }
  charLean.position.set(0, 0, 0); charLean.rotation.set(0, 0, 0);
  R.snap();
  /* one-shot calibration on the rendered geometry: lowest skinned vertex against the drawn deck top, in world units */
  avatar.updateMatrixWorld(true);
  { const v = new THREE.Vector3(); let lo = 1e9;
    m.traverse(o => { if (o.isSkinnedMesh) { const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); if (v.y < lo) lo = v.y; } } });
    if (lo < 1e8) { rigRoot.position.y -= (lo - deckTopWorld) / RIDER_SCALE; window.__soleGap = { before: +(lo - deckTopWorld).toFixed(4) }; } }
  avatar.updateMatrixWorld(true);
  { /* the rider is a silhouette with a red edge, not a lit character: darken his own materials, let the red rim do the work */
    m.traverse(o => { if (!o.isMesh || !o.material) return; const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const mt of mats) { const nm = (mt.name || '').toLowerCase(); const head = /hair|brow|beard|face|skin|head|eye/.test(nm); /* main 23:29: the hair and face were blooming gold, brighter than the coins */
        if (mt.color) mt.color.multiplyScalar(head ? .07 : .22); if (mt.emissive) mt.emissive.multiplyScalar(head ? .015 : .1); mt.needsUpdate = true; } }); }
  window.__avatarModel = m;
  { const nm = []; m.traverse(o => { if (o.isMesh && o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(mt => nm.push((mt.name || '?') + ':' + (mt.color ? mt.color.getHexString() : '-') + ':' + (mt.emissive ? mt.emissive.getHexString() : '-'))); }); window.__avatarMats = nm; }
  avatar.traverse(o => o.layers.set(1)); camera.layers.enable(1);
  window.__rider = { avatar, charLean, board, DECK_TOP, RIDER_SCALE, rig: R, rigRoot, q0: {}, rideW: 1, feet: [], legB: {} };
  /* main 01:00 (owner's character sheet, «انا عايزو زي ده»): the player is now the sheet's figure - a black body drawn by a
     glowing red outline, no face, ovoid head, cargo joggers, chunky high-tops - built from simple solids with a fresnel rim
     and an inflated backface shell. The man.glb rig stays in the scene, hidden, so every calibration below still resolves;
     nothing about his footprint, height, lane fit or hitbox changes (same avatar group, same 1.62 units tall). */
  /* main 01:26 (owner: the block figure is «وحش جدا» - nowhere near the sheet): the player is the real rigged humanoid that was
     already in the build - man.glb, with its own authored run cycle, shoulders, spine, chest, elbows, hands, knees and feet -
     wearing the sheet's material: a near-black body and a thin fresnel rim on the silhouette. A stock mesh gives the human
     outline for free; the rim traces that outline instead of tracing boxes. The block runner stays in the file as a fallback. */
  try {
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x030305, roughness: .92, metalness: 0.0, emissive: 0x000000 });
    rimMat.onBeforeCompile = (sh) => {
      sh.uniforms.uRimCol = { value: new THREE.Color(0xff2a1a) };
      sh.uniforms.uRimPow = { value: 4.6 }; /* main 13:12: 3.9 was a wide symmetric fresnel - on a near-black body that traces the whole silhouette, which is the wireframe main is seeing */
      sh.uniforms.uRimGain = { value: 0.42 };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vRimN;')
        .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  vRimN = normalize(transformedNormal);');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vRimN;\nuniform vec3 uRimCol;\nuniform float uRimPow;\nuniform float uRimGain;')
        .replace('vec3 totalEmissiveRadiance = emissive;', 'float rimD = clamp(dot(normalize(vRimN), normalize(vViewPosition)), 0.0, 1.0);\n  float side = clamp(dot(normalize(vRimN), normalize(vec3(-0.80, 0.30, 0.45))), 0.0, 1.0);\n  vec3 totalEmissiveRadiance = emissive + uRimCol * pow(1.0 - rimD, uRimPow) * uRimGain * (0.05 + 0.95 * side * side * side); /* main 13:12: the rim is weighted to the side the key light comes from, so it is a rim on one edge, not a contour round the whole figure */');
    };
    let nMats = 0;
    m.traverse(o => { if (o.isMesh) { o.material = rimMat; nMats++; } });
    window.__rimMats = nMats;
    rigRoot.visible = true;
    window.__neonRunner = null;
  } catch (e) { window.__neonRunner = null; window.__neonRunnerErr = String(e && e.message || e); }
  /* on-foot runner (owner 21:21): the model's own run clip drives the skeleton, the board prop is gone */
  try {
    const clips = (gltf.animations || []);
    if (clips.length) {
      const clip = clips.find(a => /run/i.test(a.name)) || clips[0];
      const mixer = new THREE.AnimationMixer(m);
      const act = mixer.clipAction(clip); act.reset().setLoop(THREE.LoopRepeat, Infinity).play();
      window.__runMode = { mixer, clip: clip.name, clips: clips.map(a => a.name) };
      board.visible = false; if (window.__rider && window.__rider.board) window.__rider.board.visible = false;
    } else window.__runMode = null;
  } catch (e) { window.__runMode = null; window.__runErr = String(e && e.message || e); }
  window.__avatar = { ready: true, rig: true, scale: +k.toFixed(3), boardWorld: [+bsz.x.toFixed(3), +bsz.y.toFixed(3), +bsz.z.toFixed(3)], boardScale: RIDER_SCALE, riderToBoard: +(bsz.z / (1.62 * RIDER_SCALE) * 100).toFixed(1), riderWorldH: +(1.62 * RIDER_SCALE).toFixed(3),
    gaps: R.gaps, props: R.props, bones: Object.keys(R.bones).length };
}
/* main 01:27 (owner: «وشكال جاهزه تركبي عليها الحركه»): the player is a real stock rigged humanoid.
   grab3d.com "Man in T-Shirt and Jeans", CC0, 1.78 m, rig with walk and run clips, origin at the feet.
   Its own run clip drives the skeleton; the sheet's material goes on top: near-black body, thin red fresnel
   rim tracing the real silhouette, no light of any kind on the ground under him. */
function onStockRider(gltf) {
  const m = gltf.scene;
  m.updateMatrixWorld(true);
  const b0 = new THREE.Box3().setFromObject(m), h0 = Math.max(1e-4, b0.max.y - b0.min.y);
  const k = 1.62 / h0;
  const c0 = b0.getCenter(new THREE.Vector3());
  const rigRoot = new THREE.Group();
  rigRoot.scale.setScalar(k);
  rigRoot.rotation.y = 0;                             /* main 02:11, from the character agent's four-view sheet: this model is authored facing -Z (yaw 0 puts the camera on the -Z side and that view is its front). Travel is -Z, so the rig needs no yaw at all. The Math.PI that was here turned his chest to the camera and made him run backwards. */
  rigRoot.position.set(-c0.x * k, -b0.min.y * k, -c0.z * k);
  rigRoot.add(m);
  charLean = new THREE.Group(); charLean.add(rigRoot); avatar.add(charLean);
  charLean.position.set(0, 0, 0); charLean.rotation.set(0, 0, 0);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x08070c, roughness: .95, metalness: 0.0, emissive: 0x000000 }); /* 03:00: 0x020204 was indistinguishable from the deck; 0x08070c keeps him black but gives the body a value of its own on the darkest level */
  rimMat.onBeforeCompile = (sh) => {
    sh.uniforms.uRimCol = { value: new THREE.Color(0xff2a1a) };
    sh.uniforms.uRimPow = { value: 4.4 };
    sh.uniforms.uRimGain = { value: 0.55 }; /* 03:00 (L5 contrast): at 0.0 the body was flat black, so on the dark levels the rider read as a floating outline - the reviewer's 'body goes to zero'. 0.55 with a wider power (4.4) gives the body a dark red edge gradient, so the silhouette has volume; it is on the body, not a halo around it, and it cannot speckle the interior because the term is zero where the surface faces the camera. Was 2.20, then 0.0 */
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRimN;')
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  vRimN = normalize(transformedNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRimN;\nuniform vec3 uRimCol;\nuniform float uRimPow;\nuniform float uRimGain;')
      .replace('vec3 totalEmissiveRadiance = emissive;', 'float rimD = clamp(dot(normalize(vRimN), normalize(vViewPosition)), 0.0, 1.0);\n  vec3 totalEmissiveRadiance = emissive + uRimCol * pow(1.0 - rimD, uRimPow) * uRimGain;');
  };
  let nMats = 0; m.traverse(o => { if (o.isMesh) { o.material = rimMat; o.frustumCulled = false; nMats++; } });
  window.__rimMats = nMats;
  window.__rimMat = rimMat; /* probe hook for the A/B on the rim */
  /* main 01:32: the back-faced hull attempt drew a giant red blob (the shell was not skinned the way the body is).
     Pulled out again; the fresnel rim is back at the gain he has already seen. */

  /* the model's own run clip */
  const clips = (gltf.animations || []);
  try {
    if (clips.length) {
      const clip = clips.find(a => PLAYER_CLIP.test(a.name)) || clips.find(a => PLAYER_FALLBACK_CLIP.test(a.name)) || clips[0];
      const mixer = new THREE.AnimationMixer(m);
      const act = mixer.clipAction(clip); act.reset().setLoop(THREE.LoopRepeat, Infinity); act.play();
      mixer.update(0.3);
      window.__runMode = { mixer, clip: clip.name, clips: clips.map(a => a.name) };
      board.visible = false;
    } else window.__runMode = null;
  } catch (e) { window.__runMode = null; window.__runErr = String(e && e.message || e); }
  /* feet on the avatar origin, measured on the rendered skinned geometry */
  avatar.updateMatrixWorld(true);
  { const v = new THREE.Vector3(); let lo = 1e9;
    m.traverse(o => { if (o.isSkinnedMesh) { const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i += 2) { v.fromBufferAttribute(pa, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); if (v.y < lo) lo = v.y; } } });
    const base = avatar.getWorldPosition(new THREE.Vector3()).y;
    if (lo < 1e8) { rigRoot.position.y -= (lo - base); window.__soleGap = { before: +(lo - base).toFixed(4) }; }
  }
  avatar.updateMatrixWorld(true);
  avatar.traverse(o => o.layers.set(1)); camera.layers.enable(1);
  window.__avatarModel = m;
  window.__rider = { avatar, charLean, board, DECK_TOP, RIDER_SCALE, rigRoot, feet: [] };
  window.__neonRunner = null;
  window.__stockRider = true;
  window.__avatar = { ready: true, rig: true, scale: +k.toFixed(3), srcH: +h0.toFixed(3), clips: clips.map(a => a.name), mats: nMats };
}
const riderPromise = new Promise(res => { window.__riderStart = () => res(); });
let riderStarted = false;
function loadRider() { if (riderStarted) return riderPromise; riderStarted = true;
  /* main 01:15: man.glb only. The mixamorig retarget and James_rig_20k.glb are gone from the build; the rider's pose
     comes from the procedural rig in src/rider (the same rig the approved poses page uses). */
  const _gl = new GLTFLoader();
  const _onModel = gltf => { try { onStockRider(gltf); riderReady = true; riderPct = 1; $('bootBar') && ($('bootBar').style.width = '100%'); window.__riderStart(); } catch (e) { riderFail = e; window.__avatar = { ready: false, err: String(e && e.stack || e) }; window.__riderStart(); } };
  const _onErr = e => { riderFail = e; window.__avatar = { ready: false, err: String(e && e.message || e) }; window.__riderStart(); };
  const _onProg = ev => { const tot = ev.lengthComputable && ev.total ? ev.total : MODEL_BYTES; riderPct = Math.min(1, ev.loaded / tot); const bb = $('bootBar'); if (bb) { bb.style.width = (riderPct * 100).toFixed(0) + '%'; $('bootPct').textContent = (riderPct * 100).toFixed(0) + '%'; } const bt = $('bootTxt'); if (bt) bt.textContent = tt('loading') + ' ' + (riderPct * 100).toFixed(0) + '%'; };
  /* main 05:45: the character is one file again. Git pushes 5 MB in a single commit, so the parts assembly, the
     manifest and the dot-dot paths are all gone: the game loads models/player.glb and nothing else. */
  window.__playerFile = PLAYER_MODEL;
  _gl.load(PLAYER_MODEL, _onModel, _onProg, _onErr);
  return riderPromise; }

// ---------- speed lines: a 2D screen-space overlay, no 3D particles, no extra draw calls
const SpeedFx = (() => {
  const cv = document.createElement('canvas'); cv.id = 'speedfx';
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:5;opacity:0;transition:opacity .18s linear';
  document.body.appendChild(cv); const g = cv.getContext('2d', { alpha: true });
  let w = 0, h = 0, last = 0;
  const resize = () => { w = cv.width = Math.floor(innerWidth * .5); h = cv.height = Math.floor(innerHeight * .5); };
  resize(); addEventListener('resize', resize);
  const LINES = 34, pts = [];
  for (let i = 0; i < LINES; i++) pts.push({ a: Math.random() * Math.PI * 2, r: .35 + Math.random() * .6, l: .1 + Math.random() * .22, w: .6 + Math.random() * 1.6 });
  return { set(v) { /* v 0..1 */ const o = Math.max(0, Math.min(1, v)); cv.style.opacity = (o * .75).toFixed(2); if (o <= .01) { g.clearRect(0, 0, w, h); last = 0; return; }
      const cx = w * .5, cy = h * .56; g.clearRect(0, 0, w, h);
      for (const p of pts) { p.r += .02 + o * .075; if (p.r > 1.35) { p.r = .3 + Math.random() * .12; p.a = Math.random() * Math.PI * 2; } }
      g.lineCap = 'round'; g.strokeStyle = '#fff';
      for (const p of pts) { const ca = Math.cos(p.a), sa = Math.sin(p.a), r0 = p.r * h * .9, r1 = r0 + (p.l * (1 + o * 1.8)) * h * .9;
        g.globalAlpha = o * .5 * Math.min(1, (p.r - .28) * 3); g.lineWidth = p.w; g.beginPath(); g.moveTo(cx + ca * r0, cy + sa * r0); g.lineTo(cx + ca * r1, cy + sa * r1); g.stroke(); }
      g.globalAlpha = 1; } };
})();

// ---------- particles: landing dust, pickup sparks, crash debris. One instanced mesh, so the whole system is one draw call.
const Fx = (() => {
  const N = 96, geo = new THREE.PlaneGeometry(.24, .24);
  const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 1, alphaTest: .3, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(geo, mat, N); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); scene.add(mesh);
  const P = []; for (let i = 0; i < N; i++) P.push({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, r: 0, g: 0, b: 0 });
  let head = 0, on = localStorage.getItem('lr6fx') !== '0';
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
  const emit = (x, y, z, n, o) => { if (!on) return; for (let k = 0; k < n; k++) { const p = P[head = (head + 1) % N];
      p.life = p.max = o.life; p.x = x; p.y = y; p.z = z; p.vx = (Math.random() - .5) * o.spread; p.vy = o.up * (.55 + Math.random() * .9); p.vz = (Math.random() - .5) * o.spread; p.s = o.size * (.7 + Math.random() * .7);
      _c.set(o.color); p.r = _c.r; p.g = _c.g; p.b = _c.b; } };
  return {
    get on() { return on; }, toggle() { on = !on; localStorage.setItem('lr6fx', on ? '1' : '0'); if (!on) for (const p of P) p.life = 0; return on; },
    dust(x, y, z, n = 10) { emit(x, y, z, n, { life: .45, spread: 3.2, up: 1.4, size: .5, color: 0xffd9a8 }); },
    spark(x, y, z, n = 7) { emit(x, y, z, n, { life: .32, spread: 2.6, up: 2.2, size: .3, color: 0xffd01f }); },
    burst(x, y, z, n = 24) { emit(x, y, z, n, { life: .6, spread: 5.5, up: 4.5, size: .45, color: 0xff6a1a }); },
    update(dt, cam) { _q.copy(cam.quaternion); let any = false;
      for (let i = 0; i < N; i++) { const p = P[i]; if (p.life <= 0) { _s.set(0, 0, 0); _p.set(0, -9999, 0); } else { any = true; p.life -= dt; p.vy -= 9.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const k = Math.max(0, p.life / p.max); _s.setScalar(p.s * k); _p.set(p.x, p.y, p.z); }
        _m4.compose(_p, _q, _s); mesh.setMatrixAt(i, _m4); mesh.instanceColor.setXYZ(i, p.r, p.g, p.b); }
      mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; mesh.visible = any; } };
})();

// ---------- audio (procedural, no assets)
const Audio = (() => {
  let ctx, master, muted = localStorage.getItem('lr6mute') === '1', musicT = null, step = 0, lvl = 0, wind, windG;
  const init = () => { if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; } try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ctx.destination);
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    wind = ctx.createBufferSource(); wind.buffer = buf; wind.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; windG = ctx.createGain(); windG.gain.value = 0; wind.connect(f); f.connect(windG); windG.connect(master); wind.start(); };
  const tone = (fr, dur, type = 'square', vol = .15, slide = 0, when = 0) => { if (!ctx) return; const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(fr, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, fr + slide), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02); };
  const noise = (dur, vol) => { if (!ctx) return; const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = wind.buffer; const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(g); g.connect(master); s.start(t); s.stop(t + dur); };
  const ROOT = [110, 123.5, 98, 110, 130.8, 98];
  const tick = () => { if (!ctx || muted) return; const r = ROOT[lvl], sc = [1, 1.2, 1.5, 1.8, 2, 1.5, 1.2, 1.0], n = step++ % 16;
    if (n % 4 === 0) tone(r, .22, 'sawtooth', .16); tone(r * 4 * sc[n % 8], .1, 'square', .045); if (n % 8 === 4) noise(.08, .08); if (n % 8 === 0) tone(60, .15, 'sine', .3, -30); };
  return {
    init, toggle() { muted = !muted; localStorage.setItem('lr6mute', muted ? '1' : '0'); if (master) master.gain.value = muted ? 0 : .5; return muted; }, get muted() { return muted; },
    startMusic(l) { lvl = l; if (musicT) clearInterval(musicT); musicT = setInterval(tick, 60000 / (128 + l * 6) / 4); },
    stopMusic() { clearInterval(musicT); musicT = null; if (windG) windG.gain.value = 0; }, setLevel(l) { lvl = l; if (musicT) this.startMusic(l); },
    wind(v) { if (windG) windG.gain.value = muted ? 0 : Math.min(.22, v / 200); },
    land() { noise(.12, .16); tone(95, .14, 'sine', .2, -45); }, coin() { tone(988, .08, 'square', .12); tone(1319, .14, 'square', .12, 0, .06); }, jump() { tone(280, .22, 'triangle', .2, 380); }, slide() { noise(.3, .16); },
    hit() { try { navigator.vibrate && navigator.vibrate([70, 30, 110]); } catch (e) { /* no haptics */ } noise(.5, .5); tone(120, .5, 'sawtooth', .3, -90); }, pu() { try { navigator.vibrate && navigator.vibrate(25); } catch (e) { /* no haptics */ } [523, 659, 784, 1047].forEach((f, i) => tone(f, .12, 'square', .13, 0, i * .06)); }, lvl() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'triangle', .2, 0, i * .08)); }, shield() { tone(200, .35, 'sawtooth', .25, 500); }, tap() { tone(600, .05, 'square', .1); }
  };
})();

// ---------- state
const S = { coy: 0, jumped: 0, camFade: 0, camPush: 0, camBlockedMin: false, lt: 1, lx0: 0, camX: 0, camY: 3.2, run: false, paused: false, s: 0, x: 0, lane: 0, y: 0, vy: 0, slide: 0, slideCd: 0, speed: 14, coins: 0, t: 0, over: false, shake: 0, camU: new THREE.Vector3(0, 1, 0), camP: new THREE.Vector3(), aimP: new THREE.Vector3(), level: 0, pu: { shield: 0, magnet: 0, speed: 0, boost: 0 }, boostT: 0, mul: 1, roll: 0, px: 0, dzY: 0, jumpBuf: 0, bonus: 0, seed: 0, hitT: 0, rm: false, invul: 0, camLift: 0, hits: 0 };
/* rider key light (main 4:33): the rim light separates the silhouette but the face and jacket front stayed unreadable. A short-range
   fill in front of the rider, on layer 1 only, lifts the face and the chest without touching the road or the scenery. */
const fillLight = new THREE.PointLight(0xffffff, 0.5, 3.0, 2); fillLight.position.set(0, 1.55, 1.15); fillLight.layers.set(1); player.add(fillLight);
/* main 13:38: the shield bubble is deleted, not hidden. It was a 1.3 m additive sphere on the player at .05 opacity, and even unseen it sat in the scene graph between the camera and the road - the car agent found it and read it as the wash over everything ahead. The owner rule (main 05:52) is that a power-up changes his colour and never puts a halo, disc or sphere on him, and the rim carries the state. */
let best = +localStorage.getItem('lr6best') || 0;
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const score = () => Math.floor(Math.max(0, S.s - LVSTART[S.level]) + S.coins * 10 * (S.pu.speed > 0 ? 1.5 : 1)) | 0; /* main 01:45 (reviewer: a fresh level-6 run opened with the score at 12054): the score was reading the absolute track distance, so every level after the first started on top of the old number. It is the level's own distance now, so a fresh level starts at 0. */
function banner(t1, t2) { const b = $('banner'); b.innerHTML = `<div class="b1">${t1}</div><div class="b2">${t2}</div>`; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); placeBanner(); }
// banner must never sit over the drivable road: park it in the free band above the highest visible road pixel (feel review 21:21)
function placeBanner() { const bn = $('banner'); if (!bn.classList.contains('show')) return; const st = $('stage'); const H = st.clientHeight, h = bn.offsetHeight; camera.updateMatrixWorld(); let top = 1e9; for (let s = S.s + 3; s < S.s + 150; s += 4) { const f = sample(s); for (const x of [-4.2, 0, 4.2]) { const v = f.p.clone().addScaledVector(f.R, x).project(camera); if (v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1) top = Math.min(top, (1 - v.y) / 2 * H); } } const y = Math.min(top - h - 10, H * .34); if (y < 4) { bn.style.visibility = 'hidden'; return; } bn.style.visibility = ''; bn.style.top = y.toFixed(1) + 'px'; }
/* main 01:39 (review: at 258-260 m on L1 the player died every run and the obstacle there was a jump in one run and a
   slide in the next - a coin toss, not skill). Every run now uses a fixed seed per level, so a given distance always
   carries the same obstacle and a player who learns the road is rewarded. */
const LEVEL_SEED = [10101, 20202, 30303, 40404, 50505, 60606];
function startRun(seed, atS) {
  if (!riderReady) { gateStart(seed, atS); return; }
  launchRun(seed, atS); }
async function gateStart(seed, atS) {
  for (const id of ['start', 'over', 'pauseScr', 'panel']) $(id).classList.add('hidden'); $('boot').classList.remove('hidden'); $('bootPct').textContent = (riderPct * 100).toFixed(0) + '%'; $('bootBar').style.width = (riderPct * 100).toFixed(0) + '%';
  loadRider(); await riderPromise;
  if (riderFail || !riderReady) { $('bootTxt').textContent = 'تعذر تحميل الموديل'; $('bootTxt').classList.remove('small'); return; }
  $('boot').classList.add('hidden'); launchRun(seed, atS); }
function launchRun(seed, atS) {
  for (const c of chunks) { release(c); disposeGrp(c.grp); } world.clear(); chunks.length = 0; entities = []; builtTo = 0; lastPU = -999; S.seed = seed ?? (Math.random() * 1e9 | 0); { const vs = validatedSeed(S.seed); S.trackSeed = vs.effSeed; S.seedRetries = vs.retries; } resetTrack(S.trackSeed);
  Object.assign(S, { camFade: 0, lt: 1, lx0: 0, run: true, paused: false, s: 0, x: 0, lane: 0, y: 0, vy: 0, slide: 0, slideCd: 0, speed: window.__linRamp === false ? speedAt(0) * .29 : speedAt(0) * .88, coins: 0, t: 0, over: false, shake: 0, level: 0, boostT: 0, mul: window.__linRamp === false ? .29 : .88, jumpBuf: 0, bonus: 0, hitT: 0, invul: 0, hits: 0 });
  for (const k in S.pu) S.pu[k] = 0;
  if (atS) { while (pts.length * DS < atS + 40) stepTrack(); builtTo = Math.max(0, Math.floor(atS / (CHUNK * DS)) - 1); S.s = atS; S.level = levelAt(atS); S.speed = speedAt(atS); }
  ensureTrack(S.s); S.camU.set(0, 1, 0); applyTheme(S.level, true);
  for (const id of ['start', 'over', 'pauseScr', 'panel']) $(id).classList.add('hidden'); $('hud').classList.remove('hidden'); $('pbtn').classList.remove('hidden');
  placeCamera(1); Audio.init(); Audio.startMusic(S.level); banner(NAMES_AR[S.level], NAMES[S.level]);
}
function crash(e) {
  if (NODEATH) return; /* test build: even if a hit ever reached here, it must not end the run */
  /* stop short of the hazard surface: the rider used to end up buried in the box with the camera inside it, so the last frame showed no reason for the death */
  if (e && e.d) { const stop = e.s - (e.d / 2 + .55); if (S.s > stop) S.s = stop; }
  S.over = true; S.run = false; S.hitT = .6; if (!S.rm) S.shake = .6; Audio.hit(); Fx.burst(player.position.x, player.position.y + .7, player.position.z, 26); Audio.stopMusic(); best = Math.max(best, score()); localStorage.setItem('lr6best', best);
  $('res').innerHTML = `النتيجة <b>${score()}</b> · المسافة <b>${Math.max(0, (S.s - LVSTART[S.level]) | 0)} م</b> · المستوى <b>${S.level + 1}</b> · العملات <b>${S.coins}</b><br><span class="small">أفضل نتيجة: ${best}</span>`;
  const rw = ui.results(); $('hud').classList.add('hidden'); setTimeout(() => { $('over').classList.remove('hidden'); $('pbtn').classList.add('hidden'); }, TEST ? 0 : 600);
}
function setPause(p) { if (!S.run) return; S.paused = p; $('pauseScr').classList.toggle('hidden', !p); if (p) Audio.stopMusic(); else Audio.startMusic(S.level); }
// controls
const setLane = l => { l = Math.max(-1, Math.min(1, l)); if (l !== S.lane) { S.leanDir = Math.sign(S.lane - l); S.leanHold = .3; S.lane = l; S.lx0 = S.x; S.lt = 0; } }; /* fixed-duration eased lane change, p20: 0.14 s, 2.4 m */
const act = { left: () => { if (S.paused) return; setLane(S.lane - 1); }, right: () => { if (S.paused) return; setLane(S.lane + 1); },
  jump() { if (S.paused) return; if ((S.y <= .05 || (S.coy < .09 && S.vy <= 0 && !S.jumped)) && S.slide <= 0) { S.vy = GameConfig.jumpVelocity; S.jumped = 1; S.coy = 9; Audio.jump(); } else S.jumpBuf = .12; }, /* coyote time 90 ms: a jump pressed up to 0.09 s after leaving the ground still works */
  down() { if (S.paused) return; if (S.y > .05) S.vy = -18; else if (S.slideCd <= 0) { S.slide = GameConfig.slideDuration; S.slideCd = GameConfig.slideCooldown; Audio.slide(); } } };
addEventListener('keydown', e => { if (e.key === 'Escape' || e.key.toLowerCase() === 'p') return setPause(!S.paused); if (!S.run) return; const k = e.key.toLowerCase(); if (k === 'arrowleft' || k === 'a') act.left(); if (k === 'arrowright' || k === 'd') act.right(); if (k === 'arrowup' || k === 'w' || k === ' ') act.jump(); if (k === 'arrowdown' || k === 's') act.down(); });
let t0 = null; const THR = () => Math.min(28, .12 * Math.min($('stage').clientWidth, innerHeight));
addEventListener('pointerdown', e => { t0 = { x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', e => { if (!t0 || !S.run) return; const dx = e.clientX - t0.x, dy = e.clientY - t0.y; if (Math.max(Math.abs(dx), Math.abs(dy)) > THR()) { if (Math.abs(dx) > Math.abs(dy)) (dx > 0 ? act.right : act.left)(); else (dy < 0 ? act.jump : act.down)(); t0 = { x: e.clientX, y: e.clientY }; } });
addEventListener('pointerup', () => t0 = null);
$('go').onclick = () => startRun(LEVEL_SEED[0]); $('again').onclick = () => startRun(LEVEL_SEED[0]);
/* main 01:19 (owner could not reach levels 2-6, reviewer never got past 500 m): a level row on the start menu. It starts a run at
   that level's own start distance, so the city, theme and difficulty all swap exactly as they do in normal play; progression for
   a normal run is untouched, and nothing here is hidden behind a cheat code because he needs to look at his own game. */
try {
  const menu = $('start').querySelector('.menu');
  if (menu) {
    const wrap = document.createElement('div'); wrap.style.cssText = 'display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-top:8px;width:100%';
    const lbl = document.createElement('div'); lbl.textContent = 'المراحل'; lbl.style.cssText = 'grid-column:1/-1;font-size:12px;opacity:.65;text-align:center;margin-bottom:2px';
    wrap.appendChild(lbl);
    for (let i = 0; i < 6; i++) {
      const b = document.createElement('button'); b.className = 'sec'; b.textContent = String(i + 1);
      b.style.cssText = 'padding:6px 0;font-size:14px;min-width:0';
      b.onclick = (ev) => { ev.stopPropagation(); startRun(LEVEL_SEED[i], Math.max(0, LV[i] + 2)); };
      wrap.appendChild(b);
    }
    menu.appendChild(wrap);
  }
} catch (e) { window.__lvlSelErr = String(e && e.message || e); } $('pbtn').onclick = () => setPause(true); $('resume').onclick = () => setPause(false);
{ const sl = document.getElementById('slines'); if (sl) for (let i = 0; i < 10; i++) { const el = document.createElement('i'); el.style.left = (4 + i * 9.4 + (i % 3) * 1.6) + '%'; el.style.animationDelay = (-i * .073).toFixed(3) + 's'; el.style.height = (14 + (i % 4) * 5) + '%'; el.style.opacity = (.35 + (i % 3) * .2).toFixed(2); sl.appendChild(el); } window.__slines = sl; }
$('mute').onclick = () => { Audio.init(); $('mute').textContent = Audio.toggle() ? '🔇' : '🔊'; };
$('mute').textContent = Audio.muted ? '🔇' : '🔊';
$('rm').onclick = () => { S.rm = !S.rm; $('rm').textContent = 'Reduce motion: ' + (S.rm ? 'ON' : 'OFF'); }; S.rm = REDUCE; $('rm').textContent = 'Reduce motion: ' + (S.rm ? 'ON' : 'OFF');
document.addEventListener('visibilitychange', () => { if (document.hidden) setPause(true); }); addEventListener('blur', () => setPause(true));

// themes
const tgt = { fog: new THREE.Color(), hor: new THREE.Vector3(), mid: new THREE.Vector3(), hs: new THREE.Color(), hg: new THREE.Color() }; const _sheenC = new THREE.Color();
let rimBase = 0xff3b30;
function applyTheme(l, snap) { const T = THEME[l]; { const m = T.mid, lum = .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; rimBase = (lum > .3 ? 0x0a0810 : 0xff3b30); rimMat.color.setHex(rimBase); } if (window.__outline) { const dark = l >= 4; window.__outline.pass.uniforms.uCore.value = dark ? .34 : .16; window.__outline.pass.uniforms.uHalo.value = dark ? .42 : .26; /* main 13:17: applyTheme rewrote these on every level start, so the earlier 0.14/0.30 never reached the screen - the runtime read 0.95/0.62. These are the real values now. */ } /* 03:00 (L5 player contrast): L5 and L6 are the levels where the background drops under the rim, so the outline gets a higher core and a stronger halo there. Per-level, set from the theme, so the floor travels with the level instead of being one global value */ /* outline tone follows the level's road brightness so the silhouette always separates (feel-numbers item 13) */
  /* the fog is the sky's horizon colour, not a separate dark tint: anything far away dissolves into the sky instead of
     ending in a hard black band at the horizon (the band was the sky's below-horizon colour showing through). */
  { /* night fog (02:2x): the old expression added +0.35/+0.252/+0.157 before the 1.35 gain, which is why the runtime fog was #ffdba0 - brighter than the road - and why the distance read as cream instead of night. The fog now follows the level's horizon colour and is clamped to the road's own brightness, so nothing far away is ever lighter than the asphalt. */
    const k = window.__fogK || 1.0, FOG_MAX = 0.020; /* main 01:05: the near-black clamp (.022) gave the road a hard black end; .085 lets the distance go milky, which is what separates the skyline into layers */ /* main 00:00: the far road measured 76 and was the brightest large area in frame, brighter than the band - the fog colour is what made it. Near-black fog so the road fades to black and the band glows above it. */ /* main 23:42: near-black fog. At .24 the distance dissolved into flat mid-blue and the far buildings read as cardboard */
    tgt.fog.setRGB(Math.min(T.hor[0] * .16 * k, FOG_MAX), Math.min(T.hor[1] * .16 * k, FOG_MAX), Math.min(T.hor[2] * .16 * k, FOG_MAX)); }
  { const wt = winTexes[l]; if (towerMat.map !== wt) { towerMat.map = wt; towerMat.emissiveMap = wt; towerMat.needsUpdate = true; } towerMat.emissiveIntensity = WIN_GLOW[l]; roadMat.color.setHex(ROAD_TINT[l]); roadMat.emissive.setHex(ROAD_EMIS[l]); } /* the skyline and the asphalt change with the level (main 5:38) */
  tgt.hor.set(...T.hor); tgt.mid.set(...T.mid); tgt.hs.set(T.hs); tgt.hg.set(T.hg); if (snap) blendTheme(1); swapCity(l); }
function blendTheme(k) { scene.fog.color.lerp(tgt.fog, k); roadSheenMat.color.lerp(_sheenC.setRGB(tgt.hor.x, tgt.hor.y, tgt.hor.z).multiplyScalar(.30), k) /* main 05:56: Color.copy(tgt.hor) read .r/.g/.b off a Vector3 -> NaN colour. With AdditiveBlending a NaN colour composites to black, and the 11 chunk-sized sheen quads drew the big soft dark ellipse on the deck. setRGB takes the vector's x/y/z. */; sky.material.uniforms.hor.value.lerp(tgt.hor, k); sky.material.uniforms.mid.value.lerp(tgt.mid, k); hemi.color.lerp(tgt.hs, k); hemi.groundColor.lerp(tgt.hg, k); }

// ---------- update / render
const _cpos = new THREE.Vector3(), _f3 = new THREE.Vector3(), _h = new THREE.Vector3(), _d = new THREE.Vector3(), _q3 = new THREE.Vector3(), _l = new THREE.Vector3(), _aim2 = new THREE.Vector3(); let camFadeEl = null;
/* camera collision (p25): sphere cast from the player's head to the wanted camera position against OTHER road sections (>25 m of path away, from the guard's spatial grid), road slab 8.4 wide x 0.5 thick. A hit pulls the camera in, never closer than 3.5 m; if still blocked at 3.5 m a fade overlay takes over instead of cutting through. */
const AIM_MIX = .7; /* share of the rider-straight aim point; 0 = old path-only aim, 1 = fully rider-centred */
const CAMR = .45, SLAB_HALF = 4.2 + CAMR, SLAB_T = .25 + CAMR;
function camBlocked(q) { const cx = Math.floor(q.x / CELL), cy = Math.floor(q.y / CELL), cz = Math.floor(q.z / CELL);
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const l = grid.get(gkey(cx + dx, cy + dy, cz + dz)); if (!l) continue; for (const j of l) { const a = pts[j]; if (!a || Math.abs(a.s - S.s) < 25) continue; _l.copy(q).sub(a.p); if (Math.abs(_l.dot(a.F)) < DS * .75 + CAMR && Math.abs(_l.dot(a.R)) < SLAB_HALF && Math.abs(_l.dot(a.U)) < SLAB_T) return true; } }
  return false; }
function camCollide(f, dt, snap) {
  _h.copy(f.p).addScaledVector(f.R, S.x).addScaledVector(f.U, S.y + 1.2); _d.copy(camera.position).sub(_h); const L = _d.length(); if (L < 1e-6) return; _d.divideScalar(L);
  let hit = -1; for (let k = 1; k <= 12; k++) { const t = k / 12; _q3.copy(_h).addScaledVector(_d, L * t); if (camBlocked(_q3)) { hit = t; break; } }
  let dist = L, blockedAtMin = false; if (hit > 0) { dist = Math.max(CC.minCollisionDistance, L * (hit - 1 / 12)); _q3.copy(_h).addScaledVector(_d, dist); blockedAtMin = camBlocked(_q3); }
  camera.position.copy(_h).addScaledVector(_d, dist); S.camPush = L - dist; S.camBlockedMin = blockedAtMin;
  if (!camFadeEl) { camFadeEl = document.createElement('div'); camFadeEl.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;z-index:3'; ($('stage') || document.body).appendChild(camFadeEl); }
  S.camFade += ((blockedAtMin ? 1 : 0) - S.camFade) * (snap ? 1 : 1 - Math.exp(-dt / .12)); camFadeEl.style.opacity = (S.camFade * .85).toFixed(3);
}
const _qT = new THREE.Quaternion(), _qC = new THREE.Quaternion(); let camInit = false;
function placeCamera(snap, dt = 1 / 60) {
  const f = sample(S.s), kd = k => snap ? 1 : 1 - Math.exp(-dt / k);
  S.camU.lerp(f.U, kd(CC.verticalStabilization)).normalize();
  const back = sample(Math.max(0, S.s - CC.followDistance)); /* follow distance is held exactly along the path; damping (0.12 s, exponential, dt based) applies to the side and height offsets so speed does not stretch the camera away */
  /* vertical dead zone: the camera ignores small rises and dips (bumps, kerbs, the top of a slide) and only starts
     following once the player leaves a band around the anchor, so the horizon stays steady while the rider moves in frame */
  if (S.y > S.dzY + DZ) S.dzY = S.y - DZ; else if (S.y < S.dzY - DZ) S.dzY = S.y + DZ;
  if (window.__slines) window.__slines.style.opacity = (S.rm ? 0 : Math.max(0, Math.min(1, (S.speed - 26) / 19)) * .55).toFixed(3); /* light speed lines above 17 m/s: the camera never moves closer */
  const liftT = S.y * .7; S.camLift += (liftT - S.camLift) * kd(.06); /* main 4:54: the camera rises with 70% of the rider's jump height (180 ms ease) so the jump reads without the rider drifting up frame; distance, base height, FOV and roll are untouched */
  S.camX += (S.x * .75 - S.camX) * kd(CC.positionDamping); S.camY += (CC.height + S.camLift - S.camY) * kd(CC.positionDamping);
  if (snap) { S.camX = S.x * .75; S.dzY = S.y; S.camLift = S.y * .7; S.camY = CC.height + S.camLift; }
  S.camP.copy(back.p).addScaledVector(back.R, S.camX).addScaledVector(S.camU, S.camY);
  camera.position.copy(S.camP);
  /* camera distance floor (main 23:54): the spec never allows the camera closer than 3.5 m to the rider, and at the start of a run
     the follow distance has no road behind it, so it came in to 3.25 m for the first frames. The floor is taken out of ELEVATION:
     pulling further back is impossible there (no track) and the frozen base distance/height are not touched. Applied before the
     collision push, so a real obstruction still pulls the camera in exactly as before. */
  { const pl = player.position, dx = camera.position.x - pl.x, dz = camera.position.z - pl.z, dy = camera.position.y - pl.y, hd2 = dx * dx + dz * dz, MIN = 3.5;
    if (hd2 + dy * dy < MIN * MIN) camera.position.y = pl.y + (dy >= 0 ? 1 : -1) * Math.sqrt(Math.max(0, MIN * MIN - hd2)); }
  camCollide(f, dt, snap);
  if (S.shake > 0 && !S.rm) camera.position.addScaledVector(f.R, (Math.random() - .5) * Math.min(CC.shakeMax, S.shake * .2));
  /* main 00:20 SPEED PATCH: look-ahead is v x 0.45 s (9.1 m at L1's new base, 32.6 m at L6 top) instead of a fixed 12 m,
     which was only 0.17 s of road at 72.5 m/s. The start screen and the game-over shot keep the fixed framing they had. */
  const lookAhead = S.run ? Math.max(4, S.speed * .45) : CC.lookAhead;
  const look = sample(S.s + lookAhead); const lp = look.p.clone().addScaledVector(look.R, S.x * .5).addScaledVector(look.U, 1.4);
  /* aim (main 3:41): the path-ahead look point swings away from the rider on a curve and pushed him to NDC x 0.725 (86% of the
     half frame). Blend toward a point straight ahead of the rider and ease the aim point over 180 ms, so the rider stays inside
     +-0.35 without a snap. Distance, height, FOV and roll are untouched. */
  _aim2.copy(f.p).addScaledVector(f.R, S.x).addScaledVector(f.U, 1.2).addScaledVector(f.F, lookAhead); lp.lerp(_aim2, window.__aimMix === undefined ? AIM_MIX : window.__aimMix);
  if (snap || !camInit) S.aimP.copy(lp); else S.aimP.lerp(lp, kd(.18));
  camera.up.copy(S.camU); camera.lookAt(S.aimP); _qT.copy(camera.quaternion);
  if (snap || !camInit) { _qC.copy(_qT); camInit = true; } else { const ang = _qC.angleTo(_qT); const step = Math.min(ang * kd(CC.rotationDamping), CC.maxAngularSpeedDegPerSec * Math.PI / 180 * dt); if (ang > 1e-9) _qC.rotateTowards(_qT, step); }
  camera.quaternion.copy(_qC);
  /* carving roll: bank into the lane change, scaled by how fast the rider is actually crossing (p-speed) */
  const vx = (S.x - (S.px === undefined ? S.x : S.px)) / Math.max(1e-3, dt); S.px = S.x;
  S.roll += (Math.max(-1, Math.min(1, -vx * .06)) * .055 - S.roll) * kd(.18);
  if (Math.abs(S.roll) > 1e-4) camera.rotateZ(S.roll);
  const fT = CC.fov + Math.min(1, Math.max(0, (S.speed - 26) / 46) + (S.boostT > 0 ? 1 : 0)) * (CC.fovMax - CC.fov) + 6 * Math.exp(-S.t / .6); /* main 01:06 FINAL: speed term /36 plus a 6 deg launch kick */ /* full opening by ~19.5 m/s so the ramp is visible at real top speed */ /* vertical FOV 70 -> 82, reaches 82 at 35 m/s and at boost (p25) */
  if (snap) camera.fov = fT; else { const d = (fT - camera.fov) * kd(.4), lim = 27 * dt; camera.fov += Math.max(-lim, Math.min(lim, d)); } /* <= 0.45 deg per frame at 60 Hz */
  camera.updateProjectionMatrix();
}
const puLabel = { shield: '🛡 درع ', magnet: '🧲 مغناطيس ', speed: '👟 سرعة ', boost: '⚡ بوست ' };
const REBASE_AT = 5000; let rebases = 0;
function rebase() { // floating origin: shift all active world data so coordinates stay small
  const f = sample(S.s), off = f.p.clone(); off.y = 0;
  for (const q of pts) q.p.sub(off); gen.pos.sub(off);
  for (const c of chunks) c.grp.position.sub(off);
  S.camP.sub(off); camera.position.sub(off); rebases++;
}
function update(dt) {
  if (S.paused) return;
  if (pts && S.run && sample(S.s).p.length() > (window.__rebaseAt || REBASE_AT)) rebase();
  S.t += dt; blendTheme(1 - Math.exp(-dt / 1));
  if (S.run) {
    /* SPEED PATCH (main 00:20, from the Sonic benchmark, confirmed against this build): the target is the level's own top,
       unchanged from the SPD table. What changed is where the run arrives and how fast it gets there: a level opens at BASE
       (0.70 x top) and accelerates to that top at 0.15 x top per second, so the 30% gap is 2.0 s of held throttle. The old
       mul ramp (.88 -> 1.0 in 1.2 s) reached top almost at once, which is why the acceleration was invisible however the
       number read. Boost keeps its 0.25 s exponential snap; window.__linRamp === false still gives the old exponential so
       both curves can be measured from one build. */
    const top = SPD[levelAt(S.s)][1];
    const want = top * (S.pu.speed > 0 ? 1.15 : 1) * (S.boostT > 0 ? (levelAt(S.s) >= 4 ? 1.15 : 1.4) : 1); /* main 01:06: boost capped at 1.25 in L5/L6 */
    const acc = accelAt(S.s);
    if (S.boostT > 0) S.speed += (want - S.speed) * (1 - Math.exp(-dt / .25));
    else if (window.__linRamp === false) S.speed += (want - S.speed) * (1 - Math.exp(-dt / .80));
    else S.speed = S.speed < want ? Math.min(want, S.speed + acc * dt) : Math.max(want, S.speed - acc * dt);
    S.mul = top > 0 ? S.speed / top : 1;
    S.sBefore = S.s; S.s += S.speed * dt;
    for (const k in S.pu) if (S.pu[k] > 0) S.pu[k] -= dt; if (S.boostT > 0) { S.boostT -= dt; S.invul = .2; } if (S.invul > 0) S.invul -= dt; if (NODEATH) S.invul = 1; /* test build: permanently invulnerable, so the collision loop never fires and no obstacle can stop the run */
    if (S.y <= .05) { S.coy = 0; S.jumped = 0; } else S.coy = (S.coy || 0) + dt;
    if (S.slideCd > 0) S.slideCd -= dt; if (S.jumpBuf > 0) { S.jumpBuf -= dt; if (S.y <= .05) { S.jumpBuf = 0; act.jump(); } }
    if (S.lt < GameConfig.laneChange) { S.lt = Math.min(GameConfig.laneChange, S.lt + dt); const k = S.lt / GameConfig.laneChange; S.x = S.lx0 + (S.lane * LANE - S.lx0) * k * k * (3 - 2 * k); } else S.x = S.lane * LANE;
    const wasAir = S.y > .06, vyIn = S.vy;
    S.y += S.vy * dt - .5 * GameConfig.gravity * dt * dt; S.vy -= GameConfig.gravity * dt; if (S.y < 0) { S.y = 0; S.vy = 0; }
    if (wasAir && S.y <= .06 && vyIn < -1) { /* touchdown: dust, a low thud and a shake scaled to how hard the landing was */
      Audio.land(); Fx.dust(player.position.x, player.position.y + .06, player.position.z, 12); if (!S.rm) S.shake = Math.max(S.shake, Math.min(.35, Math.abs(vyIn) * .022)); }
    if (S.slide > 0) S.slide -= dt;
    ensureTrack(S.s, 2);
    if (curCity) { const cf = sample(S.s); cityRoot.position.copy(cf.p); cityRoot.rotation.y = Math.atan2(-cf.F.x, -cf.F.z); if (curCity.update) curCity.update(dt, S.t, camera);
      if (cityBig.length) { cityRoot.updateMatrixWorld(true); const lp = cityRoot.worldToLocal(_cpos.copy(camera.position)); let hidden = 0; for (const b of cityBig) { const ins = b.box.containsPoint(lp); b.mesh.visible = !ins; if (ins) hidden++; } S.cityHidden = hidden; } }
    const lv = levelAt(S.s); if (lv !== S.level) { S.level = lv; applyTheme(lv); Audio.lvl(); Audio.setLevel(lv); banner(NAMES_AR[lv], NAMES[lv]); }
    const effH = RIDER_H * (S.slide > 0 ? .4 : 1); window.__effH = effH; /* slide: hitbox cut to 40% of the standing height */
    /* main 10:52: the hazard test was a single-frame proximity window, so at 30 fps on the later levels a block (1.9 m of
       reach) or a bar (1.5 m) could sit entirely between two frames and never be tested - red cars that do not kill. The
       segment the player travelled in s this tick is now tested against the hazard's own interval, so nothing can be stepped
       over at any frame rate. The reach is unchanged (+-0.35 m each side), so the difficulty and the boxes are the same; only
       the sampling changed. A jump in s larger than 50 m (respawn, level start, a probe) falls back to the point test, so a
       teleport can never sweep the whole track. The vertical check below still decides a jump: a car he is over in the air is
       not a hit. */
    const sPrev = (S.sBefore === undefined || Math.abs(S.s - S.sBefore) > 50) ? S.s : S.sBefore;
    const pLo = Math.min(sPrev, S.s), pHi = Math.max(sPrev, S.s);
    for (const e of entities) {
      if (e.type === 'coin') { if (!e.alive) continue; const mag = S.pu.magnet > 0 && Math.abs(e.s - S.s) < 6 && Math.abs(e.lane * LANE - S.x) < 6;
        if (mag || (Math.abs(e.s - S.s) < 1 && Math.abs(e.lane * LANE - S.x) < 1.2 && Math.abs(e.y - (S.y + 1)) < 1.3)) { e.alive = false; if (mag && Math.abs(e.s - S.s) >= 1.2) startFlight(e); else { S.coins++; Audio.coin(); } } continue; } /* main 01:25: the coin-collect spark is gone. At the coin's height it was the yellow blob on the ground under his heels; lifted to chest height it was a yellow slab on his back. Neither is wanted - the coin simply disappears and the counter moves. */ /* main 01:24: the collect spark fired at the coin's own height, which is the ground beside his feet - the blocky yellow blob he has complained about twice. It now fires at chest height and rises. */
      if (e.type === 'pu') { if (!e.alive) continue; e.m.rotation.y += dt * 2.5;
        /* main 00:45: the pickup's halo sphere is 1.7 m across and at 2 m it filled a quarter of the frame as a soft yellow disc
           that read as a sun in the sky. Same treatment as the coins: hold full size until it is close, then shrink with proximity,
           so it stays obvious down the road and stops being a light source when it is on top of the player. */
        { const dz = e.s - S.s; const k = dz >= 10 ? 1 : Math.max(.38, (dz - .5) / 9.5); e.m.scale.setScalar(k); } if (Math.abs(e.s - S.s) < 1.2 && Math.abs(e.lane * LANE - S.x) < 1.4) { e.alive = false; e.m.visible = false; Audio.pu(); if (e.kind === 'shield') S.pu.shield = 12; if (e.kind === 'magnet') S.pu.magnet = 8; if (e.kind === 'speed') S.pu.speed = 8; if (e.kind === 'boost') S.boostT = 3; } continue; }
      if (e.type !== 'mover' && e.lp && e.grp && e.m.parent) { /* a non-moving obstacle must never drift off its collision point: compare in world space, so a mesh left in the wrong chunk group is caught too */
        const ox = e.grp.position.x - e.gp0.x, oz = e.grp.position.z - e.gp0.z;
        const wx = e.lp.x + ox, wz = e.lp.z + oz;
        if (Math.abs(e.m.position.x + e.grp.position.x - wx) > .05 || Math.abs(e.m.position.z + e.grp.position.z - wz) > .05) { e.m.position.x = wx - e.grp.position.x; e.m.position.z = wz - e.grp.position.z; gateStats.snapped = (gateStats.snapped || 0) + 1; } }
      if (e.type === 'mover') { e.x = Math.sin(S.t * Math.PI * 2 / e.period + e.ph) * LANE * .5 - LANE * .5; e.m.position.copy(e.baseP).addScaledVector(e.f.R, e.x); }
      const ex = e.type === 'mover' ? e.x : e.lane * LANE, wid = e.type === 'bar' ? 99 : (e.w || LANE * .43);
      if (pHi >= e.s - e.d / 2 - .12 && pLo <= e.s + e.d / 2 + .12 && Math.abs(ex - S.x) < wid + .3) {
        /* vertical overlap between the rider box (feet S.y, head S.y + effH) and the hazard box. A slide cuts the rider
           box to 40% of its standing height, so an overhead gate passes a sliding player and kills a standing or jumping
           one, while a road-level block still hits a sliding player. */
        { const high = e.type === 'block' && e.m.userData.high; const lo = high ? 1.2 : (e.type === 'bar' ? 1.3 : 0), hi = high ? 2.4 : (e.type === 'bar' ? 1.8 : (e.h || 1));
          if (!(S.y < hi - .1 && S.y + effH > lo + .05)) continue; }
        if (S.boostT > 0 || S.invul > 0) continue;
        if (S.pu.shield > 0) { S.pu.shield = 0; S.invul = 1; S.shake = .3; Audio.shield(); e.m.visible = false; e.s = -9999; continue; }
        /* main 01:44 (owner's rule set): a RED car kills on contact; every other car costs one of THREE hits, counted
           across the whole level and never reset, and the third one ends the run. The colour is read off the hazard's own
           material, so a moving red car and a parked red car are treated the same. */
        /* main 02:26: lethality is decided when the hazard is BUILT and carried on the entity, never read off a colour at
           collision time. A red twin of a car is lethal on contact; every other hazard costs one of three hearts. */
        if (e.lethal) { crash(e); break; }
        S.hits = (S.hits || 0) + 1; S.invul = Math.max(S.invul, 1.15); S.shake = .35; Audio.hit();
        if (S.hits >= 3) { crash(e); break; }
        e.m.visible = false; e.s = -9999; continue;
      }
    }
    updateFlyers(dt);
    $('coins').textContent = S.coins; $('dist').textContent = score(); $('meters').textContent = Math.max(0, (S.s - LVSTART[S.level]) | 0); $('spd').textContent = S.speed.toFixed(1); $('lvl').textContent = 'L' + (S.level + 1);
    /* distance banner (owner: «بس بعد عدد الامتار البانر يطلع برضو»): every 500 m a neon banner slides in for three and a
       half seconds with the distance covered. Created lazily, styled to sit inside the game frame, and it never blocks input. */
    if (!window.__lrBanner) { const d = document.createElement('div'); d.id = 'lr-banner';
      d.style.cssText = 'position:fixed;left:6%;right:6%;top:9%;padding:10px 14px;border:1px solid rgba(63,230,255,.7);border-radius:10px;background:linear-gradient(90deg,rgba(6,8,16,.94),rgba(10,30,44,.88));color:#c8f9ff;font:600 15px/1.35 system-ui,-apple-system,sans-serif;text-align:center;letter-spacing:.05em;box-shadow:0 0 20px rgba(63,230,255,.32);opacity:0;transition:opacity .35s ease;pointer-events:none;z-index:40;direction:rtl';
      document.body.appendChild(d); window.__lrBanner = d; window.__lrBannerMark = -1; }
    { const mk = Math.floor(S.s / 500);
      if (S.s > 100 && mk !== window.__lrBannerMark) { window.__lrBannerMark = mk;
        window.__lrBanner.textContent = 'لوكر ران · ' + (mk * 500) + ' متر';
        window.__lrBanner.style.opacity = 1; clearTimeout(window.__lrBannerT);
        window.__lrBannerT = setTimeout(() => { window.__lrBanner.style.opacity = 0; }, 3500); } }
    if ($('hits')) $('hits').textContent = '♥'.repeat(Math.max(0, 3 - (S.hits || 0))) + '♡'.repeat(Math.min(3, S.hits || 0));
    $('pus').textContent = Object.keys(S.pu).filter(k => S.pu[k] > 0).map(k => puLabel[k] + Math.ceil(S.pu[k])).join(' · ') + (S.boostT > 0 ? ' ' + puLabel.boost + Math.ceil(S.boostT) : '');
    Audio.wind(S.speed);
    SpeedFx.set((S.speed - 12.5) / 7); Fx.update(dt, camera); /* 0 below 12.5 m/s, full at 19.5 */
  }
  { /* main 12:49 (main: "kill it and hold the face toward the camera"): no spin - every coin's face normal is its local +Y, so the quaternion is the shortest arc from +Y to the line of sight, and the row is a trail of flat medallions facing him instead of a line of flashes */ for (const c of chunks) { if (!c.im) continue; for (const e of c.cs) { const k = coinScale(e) * Math.min(1, Math.max(0, (_spk.copy(e.p).distanceTo(player.position) - 1.0) / 2.2)); _spk.copy(camera.position).sub(e.p).normalize();
      _cZ.set(0, 1, 0).addScaledVector(_spk, -_spk.y); if (_cZ.lengthSq() < 1e-4) _cZ.set(0, 0, 1); _cZ.normalize();
      _cX.crossVectors(_spk, _cZ).normalize(); _cM.makeBasis(_cX, _spk, _cZ); _q.setFromRotationMatrix(_cM); _m4.compose(e.p, _q, e.alive && k > 0.001 ? _sk.set(k, k, k) : _s0); c.im.setMatrixAt(e.i, _m4); } /* main 01:23: the coin itself, not just its reflection, was the yellow blob under his feet - it shrinks away inside 1 m and is gone by 3.2 m */ c.im.instanceMatrix.needsUpdate = true; } }
  { for (const c of chunks) { if (!c.rs) continue; for (const e of c.cs) { _spk.set(e.p.x, e.p.y - e.y + .04, e.p.z); const k2 = coinScale(e) * Math.min(1, Math.max(0, (_spk.distanceTo(player.position) - 1.2) / 2.4)); /* main 01:22 (owner twice: «لسه فيه نور تحت رجله»): no coin glow or reflection draws within 1.2 m of the player and it fades in by 3.6 m, so nothing bright ever sits on the ground under him */ _m4.compose(_spk, e.fq, e.alive ? _ss2.set(_ss.x * k2, 1, _ss.z * k2) : _s0); c.rs.setMatrixAt(e.i, _m4); } c.rs.instanceMatrix.needsUpdate = true; } }
  redLight.emissiveIntensity = 1.4 + 1.2 * Math.sin(S.t * 3.2);
  if (S.shake > 0) S.shake -= dt;
  if (pts) {
    const f = sample(S.s), p = f.p.clone().addScaledVector(f.R, S.x).addScaledVector(f.U, S.y);
    { const want = S.pu.shield > 0 ? 0x35e0ff : (S.boostT > 0 ? 0xffd01f : rimBase); if (rimMat.color.getHex() !== want) rimMat.color.setHex(want); } /* shield = cyan rim, boost = gold rim: the power-up reads on the rider's own colour, with no halo (main 05:52) */
    player.position.copy(p); groundPlane.position.x = p.x; groundPlane.position.z = p.z; orient(player, f); if (window.__neonRunner) window.__neonRunner.update(dt, S.speed, S.slide > 0); if (window.__runMode) { const rate = Math.max(.12, S.speed / RUN_REF_SPEED), T = window.__slideTune || SLIDE_TUNE; window.__runRate = rate; /* main 04:38: the Run clip kept pedalling his legs while he was lying back on the slide, so a slide read as a man running in mid-air. While sliding the mixer is parked on one authored frame and not advanced. */ if (S.slide > 0) { window.__runMode.mixer.setTime(T.clipT); window.__runMode.mixer.update(0); } else { window.__runMode.mixer.update(dt * rate); runArmPose(player); } } /* speed-driven, continuous: no threshold, no step (main 02:45) */ else if (window.__rig) {
      /* the procedural rig owns the body; the game owns the board and the camera. Pose comes from gameplay state. */
      const Rg = window.__rig;
      if (S.over) S.overT = (S.overT || 0) + dt; else S.overT = 0;
      const nm = S.over ? (S.overT > 1.1 ? 'getup' : 'crash') : (S.y > 1.05 ? 'high' : (S.y > .15 ? 'ollie' : (S.slide > 0 ? 'slide' : (S.leanHold > 0 ? (S.leanDir > 0 ? 'leanL' : 'leanR') : 'ride'))));
      if (nm !== window.__rigPose) { window.__rigPose = nm; Rg.setPose(nm); }
      window.__rigBoard = Rg.update(dt);
    }
  /* deck lock (after the mixer, or it reads last frame's pose): the deck top rides the lowest foot bone every frame, so the board stays under the soles in the jump, the descent,
     the landing and the slide instead of hanging in the air while the legs move. */
  if (window.__rider && window.__deckRest !== undefined) { const R2 = window.__rider; let lo = 1e9; for (const f of R2.feet) { f.getWorldPosition(_f3); const ly = player.worldToLocal(_f3.clone()).y; if (ly < lo) lo = ly; }
    /* the board used to be pushed every frame until the deck sat 2 cm under the lowest foot BONE. The bone is the
       ankle, not the sole, so the deck ended up ~9.5 cm above the sole and read as a board floating at ankle height
       (main 9:27). The wheels now sit on the road (board at 0) and the feet are locked to the deck by lockFeetToDeck. */
    if (lo < 1e8) { R2.board.position.y = 0; } }
  /* the board follows the rig's own board transform, so the deck rises with the feet in ollie/high instead of staying
     on the road while the rider leaves it (main 01:19). Same yaw offset as the rig root. */
  if (window.__rig && window.__rigBoard) { const bp = window.__rigBoard.boardP, bq = window.__rigBoard.boardQ, ks = window.__avatar.scale;
    board.position.set(bp.x * ks, BDECK.WHEEL_DROP + bp.y * ks, bp.z * ks); _qBB.copy(bq); _eBB.setFromQuaternion(_qBB, 'YXZ');
    board.rotation.set(_eBB.x, _eBB.y, _eBB.z); }

    { const gp = f.p.clone().addScaledVector(f.R, S.x); gp.y = f.p.y + .03; /* the disc stays on the asphalt while the rider is in the air: that is what makes a jump read, since the camera follows the rider vertically */ riderShadow.position.copy(gp); riderShadow.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.R, f.U, f.F.clone().negate())); redPool.position.copy(gp); redPool.position.y += .004; redPool.quaternion.copy(riderShadow.quaternion);
    /* the plane geometry is already laid flat in XZ, so the basis alone lays it on the road; an extra rotateX(-90) stood it on edge and the shadow rendered as a sliver */ const hk = Math.min(1, S.y / 1.9); riderShadow.scale.setScalar(1.02 * (1 - .4 * hk)); riderShadowMat.opacity = .30 - .16 * hk; /* main 01:00 (owner: «وظل بيخفي الطريق»): at .64 a near-black disc sat on the lane markings and the kerb light; halved and tightened to the shoes */ riderShadow.visible = false; /* owner 01:48: no shadow anywhere, including under the rider when he is on the ground */ } player.rotateZ(-(S.lane * LANE - S.x) * .08);
    { /* traffic: cars with their own speed move, and every car's headlight pool walks high beam -> waiting -> ordinary -> off */
      for (const e of entities) {
        if (e.type !== 'block' && e.type !== 'mover') continue;
        if (e.v) { e.s += e.v * dt; const r = rowPos(e.s, e.lane * LANE, 0); if (e.m) { e.m.position.copy(r.p); e.m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r.f.R, r.f.U, r.f.F.clone().negate())); } }
        if (e.beam) { const ph = (S.t * .30 + e.beamPh) % 4, st = ph | 0, fr = ph - st;
          const op = st === 0 ? .17 : st === 1 ? .03 + .025 * Math.abs(Math.sin(S.t * 6 + e.beamPh)) : st === 2 ? .09 : 0; /* main 06:29: at .62 the pools blew the bloom out and the horizon went white - additive light on a bloomed deck has to stay faint */
          e.beam.material.opacity = op * Math.min(1, Math.max(0, 1 - Math.abs(fr - .5) * .8)); }
      } }
    { /* guiding arrows, level 1 only, first 1,000 m */
      let on = false;
      if (S.level === 0 && S.s < 1000 && !S.over) {
        let best = null, bd = 1e9;
        for (const e of entities) { if (e.type !== 'block' && e.type !== 'mover') continue; const ds = e.s - S.s; if (ds < 7 || ds > 75) continue; if (ds < bd) { bd = ds; best = e; } } /* update() iterates `entities`; `ents` is buildChunk's local list and threw every frame in the first attempt */
        if (best) {
          const blocked = best.type === 'mover' ? -1 : best.lane;
          const cands = [-1, 0, 1].filter(l => l !== blocked);
          const safe = cands.reduce((a, l) => (Math.abs(l) < Math.abs(a) ? l : a), cands[0]);
          for (let i = 0; i < guideArrows.length; i++) {
            const s2 = S.s + 12 + i * 8; /* main 06:45: chain relative to the PLAYER at 14-38 m, not to the car. At 2-8 m a flat chevron foreshortens into a horizontal bar under his hips. */
            if (s2 > 1000 || s2 > best.s - 6) { guideArrows[i].visible = false; continue; }
            const r = rowPos(s2, safe * LANE, 1.55);
            guideArrows[i].position.copy(r.p);
            guideArrows[i].quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r.f.R, r.f.U, r.f.F.clone().negate()));
            guideArrows[i].rotateX(window.__arrowTilt !== undefined ? window.__arrowTilt : ARROW_TILT); /* tilt back toward the camera; sign settled from frames */
            guideArrows[i].visible = true; on = true;
          }
        }
      }
      if (!on) for (const a of guideArrows) a.visible = false;
    }
    const ph = S.t * 13 * (S.y > .05 ? 0 : 1); legs[0].rotation.x = Math.sin(ph) * .9; legs[1].rotation.x = -Math.sin(ph) * .9; arms[0].rotation.x = -Math.sin(ph) * .8; arms[1].rotation.x = Math.sin(ph) * .8;
    const sl = S.slide > 0; body.scale.y += ((sl ? .5 : 1) * BODY_S - body.scale.y) * .3; /* the slide squash drove scale.y back to 1 every frame, which cancelled the fallback's 1.09 match to the model */ if (!S.over) body.rotation.x += ((sl ? .5 : .12) - body.rotation.x) * .25;
    /* main 01:00 (owner: «واللعيب مش بينزلق»): the squash above lands on `body`, the fallback rider, while the visible rider lives
       under `avatar`. On foot the state changed and nothing moved, so a working slide looked broken. The visible rider now squashes
       and pitches back on the same state, and the neon runner folds its own legs inside update(). */
    if (window.__stockRider) { /* a real body squashed to 45% reads as a crushed man: he slides instead - body pitched back, hips dropped, proportions kept */
      avatar.scale.y += (RIDER_SCALE - avatar.scale.y) * .35; avatar.rotation.x += (0 - avatar.rotation.x) * .3;
      if (charLean) { const T = window.__slideTune || SLIDE_TUNE;
        charLean.rotation.x += ((sl ? T.pitch : 0) - charLean.rotation.x) * .35;
        if (sl) {
          if (!slideBones) { const B = {}; charLean.traverse(o => { if (o.isBone) B[o.name] = o; });
            const g = n => B['mixamorig' + n];
            slideBones = { B: g, L: g('LeftUpLeg'), R: g('RightUpLeg'), LK: g('LeftLeg'), RK: g('RightLeg'), NK: g('Neck'), H: g('Hips'),
              sL: boneSign(g('LeftUpLeg'), g('LeftLeg')), sR: boneSign(g('RightUpLeg'), g('RightLeg')),
              sLK: boneSign(g('LeftLeg'), g('LeftFoot')), sRK: boneSign(g('RightLeg'), g('RightFoot')),
              LA: g('LeftArm'), RA: g('RightArm'), LFA: g('LeftForeArm'), RFA: g('RightForeArm'),
              sLA: boneSign(g('LeftArm'), g('LeftForeArm')), sRA: boneSign(g('RightArm'), g('RightForeArm')),
              sLFA: boneSign(g('LeftForeArm'), g('LeftHand')), sRFA: boneSign(g('RightForeArm'), g('RightHand')) }; }
          const sb = slideBones, th = T.thighDeg * Math.PI / 180, sh = T.shinDeg * Math.PI / 180, sp = T.splay;
          aimBone(sb.L, [-sp, -Math.sin(th), -Math.cos(th)], sb.sL); aimBone(sb.R, [sp, -Math.sin(th), -Math.cos(th)], sb.sR);
          aimBone(sb.LK, [0, -Math.sin(sh), -Math.cos(sh)], sb.sLK); aimBone(sb.RK, [0, -Math.sin(sh), -Math.cos(sh)], sb.sRK);
          /* main 05:47: arms wide while running, tucked in while sliding - close to the body and slightly forward, the way
             someone drops into a slide. The wide elbows stay in the run, which is what the owner approved. */
          aimBone(sb.LA, [-.16, -.94, -.30], sb.sLA); aimBone(sb.RA, [.16, -.94, -.30], sb.sRA);
          aimBone(sb.LFA, [-.12, -.90, -.42], sb.sLFA); aimBone(sb.RFA, [.12, -.90, -.42], sb.sRFA);
          if (sb.NK) sb.NK.rotation.x = T.neck;
          if (sb.H) { const hy = sb.H.getWorldPosition(_vHip).y; charLean.position.y += (T.hips - hy) * .5; }
        } else charLean.position.y += (0 - charLean.position.y) * .35;
        window.__slidePose = { pitch: +charLean.rotation.x.toFixed(3), drop: +charLean.position.y.toFixed(3), clipT: T.clipT }; }
    } else if (!window.__neonRunner && !S.over) { avatar.scale.y += (RIDER_SCALE * (sl ? .45 : 1) - avatar.scale.y) * .35; avatar.rotation.x += ((sl ? .5 : 0) - avatar.rotation.x) * .3; } /* the airborne tilt (-.15) made the rider read as flying; the body now keeps its standing lean in the air (main 4:16) */
    /* main 13:38: bubble removed - see its definition above. */
    if (S.over) { body.rotation.x -= dt * 4; body.position.y += (0 - body.position.y) * .1; } else body.position.y = 0.028;
    placeCamera(0, dt); placeBanner();
  }
  sky.position.copy(camera.position);
  skyline.position.set(camera.position.x, camera.position.y - 6, camera.position.z); skyline.rotation.y = -S.s * 0.0009; /* mid plane: 0.09 deg per metre, a fraction of the play plane's apparent motion */ sun.position.copy(camera.position).add(new THREE.Vector3(30, 40, -120));
}
/* bloom: neon is defined by its halo, not by flat bright colour. Threshold high enough that only the emissive
   things (kerb bars, coins, signs, HUD-lit world) bloom and the asphalt stays dark. */
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(Math.max(2, innerWidth), Math.max(2, innerHeight), { type: THREE.UnsignedByteType, depthBuffer: true, stencilBuffer: false })); /* swiftshader: half-float targets render nothing; byte targets work (proved by a plain RT readback) */
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.28, 0.78) /* 2026-12-08 (main 12:14): bloom was crossing the road itself - anything bright enough turned the asphalt teal. Gate 0.52 -> 0.78 so only the true emissive cores (kerb strip 2.1, coins 1.05) cross it, strength .72 -> .55 so the halo carries the glow instead of the wash. */; /* 03:00 (main 02:55, measured on the palette): the gate was 0.88 in linear luminance and nothing in the game is that bright - cyan 0.61, gold 0.53, magenta 0.27, the player's red 0.23 - so no neon element ever bloomed and every glow in the frame was painted geometry. Gate at 0.52 lets the kerb bars, the edge lines and the coins through while the asphalt (0.05-0.07) stays out. Strength .90 -> .72 and radius .42 -> .30 so the halo bleeds without washing the deck grey. */ /* owner 01:52 «شيلي ظل النيون من علي الرصيف»:
   the halo over the pavement was the bloom pass, not a lit surface - bloom ignores geometry and bleeds outward from the bright
   kerb bars. Threshold 0.70 -> 0.88 keeps the bars themselves lit while stopping the halo from crossing the kerb. */ /* main 01:05: radius .30 gave every glow a hard edge. .62 at a lower threshold is the soft halo the concept has - coins and kerb bars bleed instead of being cut out */
composer.addPass(bloomPass);
{ /* main 01:05: the frame was linear-ish and flat. One cheap full-screen pass: a soft S-curve that deepens the blacks without
     crushing them, a small saturation lift so the neon stays coloured, and a gentle vignette that pulls the eye to the road. */
  const GradeShader = { uniforms: { tDiffuse: { value: null }, uAmt: { value: 0.0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uAmt; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 x = max(c.rgb, vec3(0.0));
        x = pow(x, vec3(0.97));                                  /* a breath of lift; 0.90 in linear space washed the black road grey */
        float l = dot(x, vec3(0.2126, 0.7152, 0.0722));
        x = mix(vec3(l), x, 1.0 + 0.06 * uAmt);                  /* a little more colour in the neon */
        /* main 06:14: the soft ellipse that survived every mesh and light was never an object - it is 8-bit banding. The deck sits
           at 11..17 out of 255 and the lighting gradient across it is smooth, so the quantiser draws a contour ring around the
           player, which reads as a dark oval. A 1/255 triangular dither breaks the contour without touching the picture. */
        float n = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453);
        x += (n - 0.5) / 255.0;
        gl_FragColor = vec4(x, c.a); }` };
  composer.addPass(new ShaderPass(GradeShader));
}
composer.addPass(new OutputPass());
window.__dbg = { composer, bloomPass, roadSheenMat, roadMat, scene, renderer };
window.__carBuild = (opts) => buildNeonCar(THREE, opts); window.__eraParams = eraParams; /* the official three chain: RenderPass -> UnrealBloomPass -> OutputPass */
/* owner 02:02: the player's red edge is a screen-space outline now, not an angle term. Each frame the runner alone is drawn into
   a half-resolution mask (white on black, every other object skipped by camera layer), then one full-screen pass dilates that
   mask by a fixed number of PIXELS and paints the difference red. Consequences, all of which were the requirements: the width is
   constant at any distance because it is measured in pixels, the body interior cannot speckle because the mask has no interior,
   it survives bloom because it is applied after the bloom pass, and cars are never traced because only the runner is in the mask. */
const maskDim = () => [Math.max(2, Math.floor(innerWidth * renderer.getPixelRatio() / 2)), Math.max(2, Math.floor(innerHeight * renderer.getPixelRatio() / 2))]; /* 02:26: half of the CANVAS, not half of the CSS box - at dpr 2 the old mask was a quarter of the canvas and the line stepped in 2 CSS px blocks */
/* main 02:31 (the frame read as a marker pen, not neon): the rim is light now, not a border. Three changes:
   1. the mask is drawn at the canvas' own resolution, so nothing stair-steps;
   2. it carries a fresnel term, so the edge is brightest where the surface turns away from the camera and dies
      where the surface faces us - the interior of the body cannot be red because the fresnel term is zero there;
   3. a blurred copy of the silhouette supplies a soft halo, so the line fades out into the dark instead of stopping dead.
   The core is the fresnel band itself, which is a couple of pixels wide, and the halo carries the presence. */
const maskSize = () => [Math.max(2, Math.round(innerWidth * renderer.getPixelRatio())), Math.max(2, Math.round(innerHeight * renderer.getPixelRatio()))];
const _ms0 = maskSize();
const maskRT = new THREE.WebGLRenderTarget(_ms0[0], _ms0[1], { type: THREE.UnsignedByteType, depthBuffer: true, stencilBuffer: false });
const haloRT = new THREE.WebGLRenderTarget(Math.max(2, _ms0[0] >> 1), Math.max(2, _ms0[1] >> 1), { type: THREE.UnsignedByteType, depthBuffer: false, stencilBuffer: false });
const haloRT2 = new THREE.WebGLRenderTarget(Math.max(2, _ms0[0] >> 1), Math.max(2, _ms0[1] >> 1), { type: THREE.UnsignedByteType, depthBuffer: false, stencilBuffer: false });
const olMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
olMat.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vRimN; varying vec3 vRimV;')
    .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  vRimN = normalize(transformedNormal);')
    .replace('#include <project_vertex>', '#include <project_vertex>\n  vRimV = normalize(-mvPosition.xyz);');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vRimN; varying vec3 vRimV;')
    .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  float fr = 1.0 - clamp(abs(dot(normalize(vRimN), normalize(vRimV))), 0.0, 1.0);\n  gl_FragColor = vec4(1.0, pow(fr, 3.2), 0.0, 1.0);');
};
const quadScene = new THREE.Scene(), quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); quadScene.add(quadMesh);
const blurMat = new THREE.ShaderMaterial({
  uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: [
    'uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;',
    'void main(){ vec4 t0 = texture2D(tSrc, vUv), t1 = texture2D(tSrc, vUv + uDir * 1.3846), t2 = texture2D(tSrc, vUv - uDir * 1.3846);',
    '  vec4 t3 = texture2D(tSrc, vUv + uDir * 3.2308), t4 = texture2D(tSrc, vUv - uDir * 3.2308);',
    '  gl_FragColor = vec4(t0.r * 0.227027 + (t1.r + t2.r) * 0.316216 + (t3.r + t4.r) * 0.070270,',
    '                      t0.g * 0.227027 + (t1.g + t2.g) * 0.316216 + (t3.g + t4.g) * 0.070270, 0.0, 1.0); }'
  ].join('\n')
});
function blurMask() {
  quadMesh.material = blurMat;
  blurMat.uniforms.tSrc.value = maskRT.texture; blurMat.uniforms.uDir.value.set(1 / haloRT.width, 0);
  renderer.setRenderTarget(haloRT); renderer.render(quadScene, quadCam);
  blurMat.uniforms.tSrc.value = haloRT.texture; blurMat.uniforms.uDir.value.set(0, 1 / haloRT.height);
  renderer.setRenderTarget(haloRT2); renderer.render(quadScene, quadCam);
}
const outlinePass = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, tMask: { value: maskRT.texture }, tHalo: { value: haloRT2.texture }, uCol: { value: new THREE.Color(0xff2a1a) }, uCore: { value: 0.14 }, uHalo: { value: 0.30 } /* main 13:10: 0.95 core traced a wireframe of the man head to boots in every frame; the core is now nearly off and only a faint halo is left */, uHaloStep: { value: new THREE.Vector2(8 / 292, 8 / 633) }, uOn: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: [
    'uniform sampler2D tDiffuse; uniform sampler2D tMask; uniform sampler2D tHalo; uniform vec3 uCol;',
    'uniform float uCore; uniform float uHalo; uniform float uOn; uniform vec2 uHaloStep; varying vec2 vUv;',
    'void main(){ vec4 c = texture2D(tDiffuse, vUv);',
    '  float gs = texture2D(tMask, vUv).g;',        /* sharp fresnel: where the surface turns away from us */
    '  float bR = texture2D(tHalo, vUv).r;',        /* blurred silhouette: 0.5 exactly on the outline */
    '  float bG = texture2D(tHalo, vUv).g;',        /* blurred fresnel: the halo around the outline */
    '  float d = (bR - 0.5) / 0.13;',               /* 0 on the outline, so the core is one thin ring of fixed width */
    '  float band = exp(-d * d);',
    '  float core = clamp(band * (0.45 + 0.55 * clamp(gs * 1.6, 0.0, 1.0)) * uCore, 0.0, 1.0);',
    '  float halo = pow(bG, 2.2) * uHalo;',
    '  c.rgb = mix(c.rgb, uCol, core * uOn) + uCol * halo * uOn;',
    '  gl_FragColor = c; }'
  ].join('\n')
});
composer.addPass(outlinePass);
/* 02:22: ShaderPass runs UniformsUtils.clone over the uniform map and that clone drops render-target textures, so the
   mask and halo uniforms have to be re-attached to the live targets after the pass is built. */
outlinePass.uniforms.tMask.value = maskRT.texture;
outlinePass.uniforms.tHalo.value = haloRT2.texture;
window.__outline = { rt: maskRT, halo: haloRT2, pass: outlinePass };
window.__outlineOn = true; outlinePass.uniforms.uOn.value = 1;
function renderSilhouetteMask() {
  const sz = maskSize();
  if (maskRT.width !== sz[0] || maskRT.height !== sz[1]) { maskRT.setSize(sz[0], sz[1]); const hw = Math.max(2, sz[0] >> 1), hh = Math.max(2, sz[1] >> 1); haloRT.setSize(hw, hh); haloRT2.setSize(hw, hh); outlinePass.uniforms.uHaloStep.value.set(8 / hw, 8 / hh); }
  const bg = scene.background, ov = scene.overrideMaterial;
  const keep = new Set(); for (let o = player; o; o = o.parent) keep.add(o);
  const hid = [];
  for (const c of scene.children) { if (!keep.has(c) && c.visible) { c.visible = false; hid.push(c); } }
  scene.overrideMaterial = olMat; scene.background = null;
  renderer.setRenderTarget(maskRT); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  for (const c of hid) c.visible = true;
  scene.overrideMaterial = ov; scene.background = bg;
  blurMask();
  renderer.setRenderTarget(null);
}
window.__silhouetteMask = renderSilhouetteMask;
window.__bloom = bloomPass; window.__composer = composer;
let pr = Math.min(devicePixelRatio, innerWidth < 800 ? 1.5 : 2);
const ro = new ResizeObserver(() => resize()); ro.observe($('stage'));
function resize() { const st = $('stage'), w = st.clientWidth, h = st.clientHeight; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (window.__composer) window.__composer.setSize(w, h); }
addEventListener('resize', resize); resize(); mark('resize');
resetTrack(7); ensureTrack(0); S.camU.set(0, 1, 0); placeCamera(1); applyTheme(0, true);
function applyProfile() { const Q = QualityProfiles[PROFILE]; pr = Math.min(devicePixelRatio, 2); /* main 4:33: the full 2x on phones; the profile cap that held phones at 1.5x is gone */ /* phones were capped at 1.5x; main 4:33 wants the full 2x for sharpness */ AHEAD = Q.lookAhead; if (renderer) renderer.setPixelRatio(pr); try { localStorage.setItem('lr6q', PROFILE); } catch (e) { } }
let last = performance.now(), fAcc = 0, fN = 0;
function loop(now) {
  /* weak devices (review 3:14): clamping a long frame to 0.05 s ran the world in slow motion on anything under 20 fps.
     A frame longer than 50 ms is now split into sub-steps of at most 50 ms (capped at 3), so world time matches real time. */
  const raw = (now - last) / 1000; last = now;
  const steps = raw > .05 ? Math.min(3, Math.ceil(raw / .05)) : 1; const dt = Math.min(.05, raw / steps);
  for (let i = 0; i < steps; i++) { if (!S.run && !S.over) { S.s += 8 * dt; ensureTrack(S.s); } update(dt); }
  if (window.__outlineOn) renderSilhouetteMask(); composer.render(); window.__composerFrames = (window.__composerFrames || 0) + 1; window.__loopFrames = (window.__loopFrames || 0) + 1; requestAnimationFrame(loop);
  /* adaptive quality, driven by measured frame rate rather than a device list. Every device starts on HIGH (nobody is
     given the low tier by default). If the measured rate misses the tier's target the tier steps down (pixel ratio and
     look-ahead apply at once, and newly built chunks are cheaper); if it beats the target with room to spare the tier
     steps up once. The chosen tier is stored, so the next load starts where the device actually landed. */
  if (S.run && !S.paused) { fAcc += dt; fN++; if (fAcc > 3) {
    const fps = fN / fAcc; fAcc = 0; fN = 0; const order = ['LOW', 'MEDIUM', 'HIGH', 'ULTRA'], i = order.indexOf(PROFILE), T = QualityProfiles[PROFILE];
    S.fps = Math.round(fps);
    if (fps < T.targetFps * .8) {
      if (i > 0) { PROFILE = order[i - 1]; applyProfile(); S.tierDrops = (S.tierDrops || 0) + 1; }
      else if (pr > .75) { pr = Math.max(.75, pr - .25); resize(); }
    } else if (fps > T.targetFps * 1.25 && i < order.length - 1 && !S.tierUpDone) { PROFILE = order[i + 1]; S.tierUpDone = 1; applyProfile(); }
  } }
}
/* main 01:39 (review: the level buttons resumed a checkpoint, so per-level testing was impossible). Test control:
   __startLevel(n) starts level n at its own zero, fixed seed, and returns what it started. Also ?level=N in the URL. */
window.__startLevel = (n) => { const i = Math.max(0, Math.min(5, (n | 0) - 1)); startRun(LEVEL_SEED[i], LVSTART[i] + 2); return { level: i + 1, from: LVSTART[i] + 2, seed: LEVEL_SEED[i] }; };
if (!TEST) requestAnimationFrame(loop);

// ---------- UI screens (p.41): main menu, settings, how to play, credits, privacy, continue, language, results
const LVSTART = [0, 1000, 2500, 5000, 8000, 12000];
const T = {
  ar: { loading: 'جارٍ التحميل…', sub: 'V6 · دائرة صناعية معلّقة', play: 'ابدأ', cont: 'كمّل', paused: 'متوقف', resume: 'متابعة', rm: 'تقليل الحركة', how: 'طريقة اللعب', settings: 'الإعدادات', credits: 'الشكر والتراخيص', privacy: 'الخصوصية', back: 'رجوع', best: 'أفضل', crash: 'خسرت', retry: 'مرة تانية', menu: 'القائمة الرئيسية',
    howT: 'اسحب يمين وشمال للتحويل بين المسارات.<br>اسحب لفوق للنط، ولتحت للانزلاق تحت العوائق.<br>اجمع العملات والـ power-ups: درع، مغناطيس، سرعة، دفعة.<br>العائق الأصفر والأحمر والبرتقالي والأزرق: دايما فيه مسار آمن.<br>الكيبورد: A D للتحويل، W أو Space للنط، S للانزلاق، P للإيقاف.',
    credT: 'LOCKER RUN V6<br>تصميم وتنفيذ: فريق Locker.<br>كل حاجة في اللعبة مرسومة بالكود (three.js وWeb Audio)، ما عدا شخصية اللاعب: مجسّم 3D بيتحمّل مع اللعبة.<br>التراخيص: three.js تحت MIT، والتفاصيل في <a href="LICENSES.md" target="_blank" rel="noopener">LICENSES.md</a>.', privT: 'اللعبة بتحفظ على جهازك بس: أفضل نتيجة، الرصيد، آخر مستوى وصلتله، الصوت واللغة. مفيش حساب ولا تتبع ولا إعلانات، ومفيش بيانات بتتبعت لأي حد.',
    sound: 'الصوت', rm: 'تقليل الحركة', lang: 'اللغة', on: 'شغّال', off: 'مقفول', reset: 'مسح التقدم المحفوظ', missions: 'المهام', reward: 'المكافأة', total: 'إجمالي الرصيد',
    m1: 'اجمع 40 عملة', m2: 'اوصل 1500 م', m3: 'اوصل المستوى 3', score: 'النتيجة', dist: 'المسافة', lvl: 'المستوى', coins: 'العملات' },
  en: { loading: 'Loading…', sub: 'V6 · Suspended Industrial Circuit', play: 'PLAY', cont: 'CONTINUE', paused: 'Paused', resume: 'Resume', rm: 'Reduce motion', how: 'How to Play', settings: 'Settings', credits: 'Credits', privacy: 'Privacy', back: 'Back', best: 'Best', crash: 'CRASH', retry: 'RETRY', menu: 'Main Menu',
    howT: 'Swipe left/right to change lanes.<br>Swipe up to jump, down to slide under bars.<br>Collect coins and power-ups: shield, magnet, speed, boost.<br>Yellow, red, orange and blue obstacles always leave a safe route.<br>Keyboard: A D lanes, W/Space jump, S slide, P pause.',
    credT: 'LOCKER RUN V6<br>Design and build: the Locker team.<br>Everything in the game is drawn in code (three.js, Web Audio) except the player character, which is a 3D model file loaded with the game.<br>Licenses: three.js under MIT, details in <a href="LICENSES.md" target="_blank" rel="noopener">LICENSES.md</a>.', privT: 'The game only saves to this device: best score, wallet, highest level reached, sound and language. No account, no tracking, no ads, nothing is sent anywhere.',
    sound: 'Sound', rm: 'Reduce motion', lang: 'Language', on: 'ON', off: 'OFF', reset: 'Reset saved progress', missions: 'Missions', reward: 'Reward', total: 'Wallet',
    m1: 'Collect 40 coins', m2: 'Reach 1500 m', m3: 'Reach level 3', score: 'Score', dist: 'Distance', lvl: 'Level', coins: 'Coins' } };
let lang = localStorage.getItem('lr6lang') || 'ar';
const tt = k => T[lang][k];
const wallet = () => +localStorage.getItem('lr6wallet') || 0, cp = () => +localStorage.getItem('lr6cp') || 0;
const ui = {
  apply() { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.querySelectorAll('[data-t]').forEach(e => e.textContent = tt(e.dataset.t)); $('wal').textContent = wallet(); $('bst').textContent = best; $('cont').classList.toggle('hidden', cp() < 1); if (cp() >= 1) $('cont').textContent = tt('cont') + ' · L' + (cp() + 1); },
  menu() { for (const id of ['over', 'panel', 'pauseScr']) $(id).classList.add('hidden'); $('start').classList.remove('hidden'); $('hud').classList.add('hidden'); $('pbtn').classList.add('hidden'); ui.apply(); },
  panel(title, html) { $('start').classList.add('hidden'); $('panel').classList.remove('hidden'); $('pTitle').textContent = title; $('pBody').innerHTML = html; $('pBack').textContent = tt('back'); },
  settings() { const row = (id, label, val) => `<button id="${id}" class="sec"><span class="mrow"><span>${label}</span><b>${val}</b></span></button>`;
    ui.panel(tt('settings'), row('sSnd', tt('sound'), Audio.muted ? tt('off') : tt('on')) + row('sFx', (lang === 'ar' ? 'الجزيئات' : 'Particles'), Fx.on ? tt('on') : tt('off')) + row('sRm', tt('rm'), S.rm ? tt('on') : tt('off')) + row('sLang', tt('lang'), lang === 'ar' ? 'عربي' : 'English') + row('sRes', tt('reset'), '')); 
    $('sSnd').onclick = () => { Audio.init(); Audio.toggle(); $('mute').textContent = Audio.muted ? '🔇' : '🔊'; ui.settings(); }; $('sFx').onclick = () => { Fx.toggle(); ui.settings(); }; $('sRm').onclick = () => { S.rm = !S.rm; ui.settings(); };
    $('sLang').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; localStorage.setItem('lr6lang', lang); ui.apply(); ui.settings(); }; $('sRes').onclick = () => { /* clearing progress used to wipe it on the first tap (main 4:25): it now asks for a second tap within 4 s */
      const el = $('sRes'); if (!el.dataset.arm) { el.dataset.arm = '1'; el.dataset.old = el.textContent; el.textContent = lang === 'ar' ? 'متأكد؟ اضغط تاني' : 'Sure? Tap again'; clearTimeout(el._t); el._t = setTimeout(() => { delete el.dataset.arm; el.textContent = el.dataset.old; }, 4000); return; }
      clearTimeout(el._t); delete el.dataset.arm; el.textContent = el.dataset.old; for (const k of ['lr6cp', 'lr6wallet', 'lr6best']) localStorage.removeItem(k); best = 0; ui.apply(); ui.settings(); }; },
  results() { const ms = [[tt('m1'), S.coins >= 40, 50], [tt('m2'), S.s >= 1500, 100], [tt('m3'), S.level >= 2, 150]]; let gain = 0; for (const m of ms) if (m[1]) gain += m[2]; gain += S.coins; /* the coins the run collected are part of the reward, not just the mission bonus: a 4-coin run used to show a reward of +0 */
    localStorage.setItem('lr6wallet', wallet() + gain); localStorage.setItem('lr6cp', Math.max(cp(), S.level));
    $('res').innerHTML = `${tt('score')} <b>${score()}</b> · ${tt('dist')} <b>${Math.max(0, (S.s - LVSTART[S.level]) | 0)}</b> · ${tt('lvl')} <b>${S.level + 1}</b> · ${tt('coins')} <b>${S.coins}</b><br><span class="small">${tt('best')}: ${best}</span>`;
    $('missions').innerHTML = `<b>${tt('missions')}</b>` + ms.map(m => `<div class="mrow ${m[1] ? 'ok' : 'no'}"><span>${m[1] ? '✔' : '✖'} ${m[0]}</span><span>${m[1] ? '+' + m[2] : m[2]} 🪙</span></div>`).join('') + `<div class="mrow"><b>${tt('reward')}: <span dir="ltr">+${gain}</span> 🪙</b><span>${tt('total')}: ${wallet()} 🪙</span></div>`;
    $('bst').textContent = best; $('wal').textContent = wallet(); return gain; } };
$('bHow').onclick = () => ui.panel(tt('how'), tt('howT')); $('bCred').onclick = () => ui.panel(tt('credits'), tt('credT')); $('bPriv').onclick = () => ui.panel(tt('privacy'), tt('privT')); $('bSet').onclick = () => ui.settings();
$('pBack').onclick = () => ui.menu(); $('bMenu').onclick = () => ui.menu(); $('cont').onclick = () => startRun(LEVEL_SEED[Math.min(cp(), 5)], LVSTART[Math.min(cp(), 5)] + 5);
$('bLang').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; localStorage.setItem('lr6lang', lang); ui.apply(); };
ui.apply(); mark('ui');
function effSeedOf(seed, r) { return (seed + r * SEED_STRIDE) >>> 0; }
/* validated generation: whole chain regenerated with seed offset (<= MAX_RETRY retries) when the guard cannot place a segment; never a silent near-miss */
function trackChain(seed, nSeg, skipS = 0) { const tried = []; strictGuard = true;
  try { for (let r = 0; r <= MAX_RETRY; r++) { resetTrack(effSeedOf(seed, r)); try { while (pts.length * DS < skipS) stepTrack(); while (gen.left > 0) stepTrack(); const i0 = pts.length, n0 = gen.n, bounds = []; while (gen.n < n0 + nSeg) { if (gen.left <= 0) bounds.push(pts.length - i0); stepTrack(); } chainInfo = { retries: r, effSeed: effSeedOf(seed, r), failed: false, tried }; return { pts: pts.slice(i0), bounds }; } catch (e) { if (!e.guard) throw e; tried.push({ effSeed: effSeedOf(seed, r), ...e.guard }); } }
    chainInfo = { retries: MAX_RETRY + 1, failed: true, tried }; return { pts: [], bounds: [], failed: true }; } finally { strictGuard = false; } }
let chainInfo = null;
/* game: pick the effective seed whose first HORIZON_M metres pass the strict guard; beyond that, a guard failure falls back to the best candidate and is counted (lateFallbacks) */
function validatedSeed(seed, horizonM = 12000) { strictGuard = true; try { for (let r = 0; r <= MAX_RETRY; r++) { resetTrack(effSeedOf(seed, r)); try { while (pts.length * DS < horizonM) stepTrack(); return { effSeed: effSeedOf(seed, r), retries: r }; } catch (e) { if (!e.guard) throw e; } } } finally { strictGuard = false; } return { effSeed: seed >>> 0, retries: MAX_RETRY + 1, failed: true }; }
for (const c of [0xffd01f, 0xff2a2a, 0xff8a1f, 0x2a8fff]) hazMats[c] = hazMats[c] || new THREE.MeshStandardMaterial({ map: hazard, color: c, roughness: .5, metalness: .5, emissive: c, emissiveIntensity: .25 });
elecMat = elecMat || new THREE.MeshStandardMaterial({ map: hazardW, emissiveMap: hazardW, emissive: 0x6ab4ff, emissiveIntensity: 1.2, roughness: .4 }); elecMat.userData.shared = 1; for (const k in hazMats) hazMats[k].userData.shared = 1; /* every lazily created shared material exists before play */
loadRider();
window.__shapes = { buildShape, placeShape, ACCEPTED: SHAPE_NAMES, requiredRadius, frameAt: (ss) => sample(ss), ensureTrack: (ss) => ensureTrack(ss) };
window.__ents = () => entities; window.__v3 = THREE.Vector3; window.__THREE = THREE; window.__coinGeo = coinGeo; window.__coinMat = coinMat; /* probe hook for the magnet clip */ window.__makePU = makePU; window.__puColors = PowerUpColors; /* probe hook for the 600 m pickup measurement */ window.__g = { scene, world, gridAdd, sightOK, speedAt, player, ahead: () => AHEAD, CHUNK, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles }), rebases: () => rebases, rebase, chunks: () => chunks, ensure: (s) => ensureTrack(s), geoCreated: () => geoCreated, geoSrc: () => geoSrc, OB, riderShadow, RIDER_H, headRef: () => headBone, playerRef: () => player, chunksRef: () => chunks, roadHit: (x, y, z) => { const rc = new THREE.Raycaster(new THREE.Vector3(x, y + .8, z), new THREE.Vector3(0, -1, 0), 0, 3); roadMat.side = THREE.DoubleSide; const meshes = []; for (const c of chunks) c.grp.traverse(o => { if (o.material === roadMat) meshes.push(o); }); const h = rc.intersectObjects(meshes, false)[0]; roadMat.side = THREE.FrontSide; return h ? h.point.y : null; }, renderer, gateStats, trackChain, trackStats: () => ({ rejectFails, failCases, rejects, lateFallbacks }), trackJoints: () => joints, trackInfo: () => ({ retries: window.__lastRetries || 0, tried: window.__lastTried || 0 }), advance: (s) => { S.s = s; S.level = levelAt(s); S.speed = speedAt(s); ensureTrack(s); if (window.__collectOn) for (const e of entities) { const k = e.type + '|' + e.lane + '|' + Math.round(e.s) + '|' + (e.d || 0) + '|' + (e.h || 0) + '|' + (e.y || 0); if (!window.__collectMap.has(k)) window.__collectMap.set(k, { type: e.type, lane: e.lane, s: e.s, d: e.d, h: e.h, y: e.y }); } },
  collect: (on) => { if (on) { window.__collectOn = true; window.__collectMap = new Map(); return []; } window.__collectOn = false; const out = [...(window.__collectMap || new Map()).values()]; window.__collectMap = new Map(); return out; }, validateList: (l) => validateObstacles(l, GameConfig, speedAt, reactAt), validateTrackPts: (p) => validateTrack(p, speedAt, levelAt, GameConfig), setPts: (p) => { pts = p; }, ui,  S, act, startRun, step(dt) { if (!S.run && !S.over) { S.s += 8 * dt; ensureTrack(S.s); } update(dt); renderer.render(scene, camera); }, entities: () => entities, sample, pts: () => pts, gen: n => { while (pts.length < n) stepTrack(); }, validate: () => ({ track: validateTrack(pts, speedAt, levelAt, GameConfig), obstacles: validateObstacles(entities, GameConfig, speedAt, reactAt) }), QualityProfiles, GameConfig, CC, levelAt, speedAt, camera, THREE, render: () => renderer.render(scene, camera), upd: dt => update(dt) };
