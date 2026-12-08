import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const Q = new URLSearchParams(location.search);
const VAR = Math.max(1, Math.min(5, +(Q.get('v') || 1)));
const W = +(Q.get('w') || 1200), H = +(Q.get('h') || 1500);

const P = { orange: '#f97316', orangeDark: '#c2410c', black: '#0c0c0d', s1: '#17171a', s2: '#1d1d21', s3: '#26262b', s4: '#2e2e33', s5: '#3a3a40', cream: '#f2efe9', cream2: '#c9c3b9', red: '#ff4040' };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.04;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
{ const c = document.createElement('canvas'); c.width = 8; c.height = 512; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#3a3a40'); g.addColorStop(.52, '#1d1d21'); g.addColorStop(1, '#0c0c0d');
  x.fillStyle = g; x.fillRect(0, 0, 8, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }

const camera = new THREE.PerspectiveCamera(35, W / H, .1, 60);
camera.position.set(2.34, 1.56, -3.02); camera.lookAt(0, .90, .04);
scene.add(new THREE.HemisphereLight(0x9aa3b2, 0x0c0c0d, .5));
const key = new THREE.DirectionalLight(0xfff2e2, 2.7);
key.position.set(-2.1, 3.1, -2.3); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 3; key.shadow.bias = -0.0006;
const sc = key.shadow.camera; sc.left = -2.6; sc.right = 2.6; sc.top = 3.2; sc.bottom = -1.2; sc.near = .5; sc.far = 12;
scene.add(key);
const fill = new THREE.DirectionalLight(0xa8c0e0, .8); fill.position.set(2.9, 1.5, -1.4); scene.add(fill);
const rim = new THREE.DirectionalLight(0xff7a1f, 2.2); rim.position.set(-1.3, 2.5, 2.7); scene.add(rim);
const kick = new THREE.PointLight(0xf97316, 1.7, 4, 2); kick.position.set(1.5, .3, 1.5); scene.add(kick);
{ const gr = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: .92, metalness: .06 }));
  gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; scene.add(gr); }

const M = o => new THREE.MeshStandardMaterial(o);
const matte = (c, r = .68, m = .15) => M({ color: c, roughness: r, metalness: m });
const neon = (c = P.orange, i = 2.6) => M({ color: c, emissive: c, emissiveIntensity: i, roughness: .3, metalness: 0 });
const chrome = (c = '#e2e6ec') => M({ color: c, metalness: 1, roughness: .16, envMapIntensity: 1.2 });
const steel = (c = '#787d87') => M({ color: c, metalness: .92, roughness: .38, envMapIntensity: .95 });
const tire = M({ color: 0x111114, roughness: .94, metalness: .03 });

const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const cyl = (rt, rb, h, m, s = 20) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m);
const sph = (r, m, s = 22) => new THREE.Mesh(new THREE.SphereGeometry(r, s, s / 2 | 0), m);
const tor = (r, t, m, s = 22, arc = Math.PI * 2) => new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, s, arc), m);
const put = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; return o; };
function seg(a, b, rad, m, rt) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = new THREE.Vector3().subVectors(B, A), L = d.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt ?? rad, rad, L, 16), m);
  mesh.position.copy(A).addScaledVector(d, .5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
}
function hazTex(a = P.orange, b = P.black) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = b; x.fillRect(0, 0, 128, 128); x.fillStyle = a;
  for (let i = -128; i < 256; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 30, 0); x.lineTo(i + 30 + 128, 128); x.lineTo(i + 128, 128); x.closePath(); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function wordTex(mode) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 256; const x = c.getContext('2d');
  x.translate(640, 0); x.scale(-1, 1); /* the bent panel is seen from its own back, so the canvas is mirrored once here */
  x.font = '900 132px "Arial Black", Impact, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const txt = 'LOCKER';
  if (mode === 'chrome') {
    const g = x.createLinearGradient(0, 40, 0, 220);
    g.addColorStop(0, '#ffffff'); g.addColorStop(.38, '#dcd6cc'); g.addColorStop(.49, '#5f636b'); g.addColorStop(.57, '#f2efe9'); g.addColorStop(1, '#9aa0a8');
    x.lineWidth = 12; x.strokeStyle = 'rgba(10,10,12,.95)'; x.strokeText(txt, 320, 132);
    x.fillStyle = g; x.fillText(txt, 320, 132);
  } else if (mode === 'neon') {
    x.shadowColor = P.orange; x.shadowBlur = 44; x.fillStyle = '#ffe0bd'; x.fillText(txt, 320, 132);
    x.shadowBlur = 16; x.lineWidth = 6; x.strokeStyle = P.orange; x.strokeText(txt, 320, 132);
  } else {
    x.lineWidth = 11; x.strokeStyle = 'rgba(10,10,12,.85)'; x.strokeText(txt, 320, 132);
    x.fillStyle = P.cream; x.fillText(txt, 320, 132);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// wordmark bent around the curve of the jacket back
function curvedWordmark(mode, R, height, width) {
  const geo = new THREE.PlaneGeometry(width, height, 40, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vy = p.getY(i), a = vx / R; p.setXYZ(i, R * Math.sin(a), vy, -(R - R * Math.cos(a))); }
  geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: wordTex(mode), transparent: true, roughness: .38, metalness: .6, envMapIntensity: 1.1, side: THREE.DoubleSide });
  if (mode === 'neon') { m.emissiveMap = m.map; m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 1.7; }
  const mesh = new THREE.Mesh(geo, m); return mesh;
}

const CFG = {
  1: { name: 'official', jacket: P.orangeDark, jacket2: P.orange, pants: '#1a1a1d', helmet: 'chrome', deck: P.s1, deck2: P.s2, neon: true, plates: false, word: 'chrome' },
  2: { name: 'vault', jacket: P.s3, jacket2: P.s4, pants: P.s2, helmet: 'steel', deck: P.s1, deck2: P.s3, neon: true, plates: true, word: 'chrome' },
  3: { name: 'neon', jacket: P.black, jacket2: '#141417', pants: P.black, helmet: 'ring', deck: P.black, deck2: '#141417', neon: 'heavy', plates: false, word: 'neon' },
  4: { name: 'chrome', jacket: '#c9ced6', jacket2: '#e6eaef', pants: P.s3, helmet: 'chrome', deck: P.s4, deck2: '#b9c0c9', neon: true, plates: false, word: 'chrome', metal: true },
  5: { name: 'graphic', jacket: P.cream, jacket2: P.orange, pants: '#2a2a2e', helmet: 'matte', deck: P.s3, deck2: P.cream, neon: false, plates: false, word: 'cream', flat: true }
};

function wheel(rr, width, neonRim) {
  const g = new THREE.Group();
  g.add(put(cyl(rr, rr, width, tire), 0, 0, 0, 0, 0, Math.PI / 2));
  g.add(put(cyl(rr * .58, rr * .58, width * 1.02, steel(), 24), 0, 0, 0, 0, 0, Math.PI / 2));
  g.add(put(cyl(rr * .18, rr * .18, width * 1.12, chrome(), 16), 0, 0, 0, 0, 0, Math.PI / 2));
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    const sp = put(box(width * 1.05, rr * .46, .022, steel('#9aa0a8')), 0, Math.cos(a) * rr * .33, Math.sin(a) * rr * .33, a, 0, 0);
    g.add(sp);
  }
  if (neonRim) { const t = tor(rr * .82, .012, neon(P.orange, 2.4), 26); put(t, 0, 0, 0, 0, Math.PI / 2, 0); g.add(t); }
  return g;
}

function build(cfg) {
  const G = new THREE.Group();
  const mJk = cfg.metal ? M({ color: cfg.jacket, metalness: .95, roughness: .22, envMapIntensity: 1.2 }) : matte(cfg.jacket, .52, .2);
  const mJk2 = cfg.metal ? M({ color: cfg.jacket2, metalness: .95, roughness: .18, envMapIntensity: 1.2 }) : matte(cfg.jacket2, .48, .22);
  const mPants = matte(cfg.pants, .82, .12);
  const mDeck = matte(cfg.deck, .55, .45), mDeck2 = matte(cfg.deck2, .6, .3);
  const mNeon = neon(P.orange, cfg.neon === 'heavy' ? 3.4 : 2.4);
  const mSteel = steel(), mChrome = chrome(), mDark = M({ color: 0x0b0b0e, metalness: .6, roughness: .1 });

  // ================= scooter
  const S = new THREE.Group(); G.add(S);
  S.add(put(box(.34, .06, 1.02, mDeck), 0, .27, .02));
  S.add(put(box(.32, .012, .96, matte('#101012', .95, .05)), 0, .305, .02));   // grip tape
  for (const sx of [-1, 1]) S.add(put(box(.02, .05, .94, mDeck2), sx * .175, .275, .02));
  const skirt = M({ map: hazTex(P.orange, P.black), roughness: .6, metalness: .3 }); skirt.map.repeat.set(3, 1);
  for (const sx of [-1, 1]) S.add(put(box(.026, .12, .84, skirt), sx * .183, .22, .02));
  S.add(put(box(.24, .13, .46, mDeck2), 0, .18, -.14));                          // battery box
  S.add(put(box(.245, .012, .012, mNeon), 0, .13, -.36));
  // kicktail + rear deck
  S.add(put(box(.30, .05, .26, mDeck2), 0, .31, -.58, -.28, 0, 0));
  // wheels
  const rw = wheel(.26, .12, cfg.neon === 'heavy'); put(rw, 0, .26, -.52); S.add(rw);
  const fw = wheel(.24, .10, cfg.neon === 'heavy'); put(fw, 0, .24, .58); S.add(fw);
  // rear fender hugging the wheel
  const fend = tor(.30, .035, mDeck2, 24, Math.PI * .78); put(fend, 0, .26, -.52, 0, Math.PI / 2, Math.PI * .11); S.add(fend);
  // front fork + stem + bar
  for (const sx of [-1, 1]) S.add(seg([sx * .07, .34, .50], [sx * .05, .24, .585], .018, mSteel));
  S.add(seg([0, .32, .50], [0, .99, .46], .062, mSteel));
  S.add(put(cyl(.03, .03, .56, mSteel), 0, 1.00, .46, 0, 0, Math.PI / 2));
  for (const sx of [-1, 1]) {
    S.add(put(cyl(.038, .038, .14, matte('#141416', .9, .05)), sx * .245, 1.00, .46, 0, 0, Math.PI / 2));
    S.add(seg([sx * .245, 1.00, .40], [sx * .245, .96, .34], .012, mSteel));   // brake lever
  }
  S.add(put(box(.10, .07, .12, mSteel), 0, .94, .52));                         // headlight housing
  S.add(put(box(.09, .05, .02, neon('#ffd7b0', 2.0)), 0, .94, .585));
  S.add(put(box(.12, .045, .04, neon(P.red, 2.2)), 0, .30, -.60));
  S.add(put(box(.10, .07, .012, matte('#e8e4dc', .7, .1)), 0, .24, -.60));     // plate
  if (cfg.neon === 'heavy') {
    for (const sx of [-1, 1]) S.add(put(box(.012, .012, .92, mNeon), sx * .185, .30, .02));
    S.add(put(box(.012, .26, .012, mNeon), 0, .66, -.55));
  }
  if (cfg.plates) for (const sx of [-1, 1]) for (const z of [-.16, .20]) S.add(put(cyl(.022, .022, .016, mChrome), sx * .188, .255, z, 0, 0, Math.PI / 2));

  // ================= rider
  const R = new THREE.Group(); G.add(R);
  for (const sx of [-1, 1]) {
    R.add(seg([sx * .105, 1.00, .00], [sx * .145, .73, .19], .088, mPants));    // thigh
    R.add(put(sph(.088, mPants), sx * .145, .73, .19));                          // knee
    R.add(put(box(.10, .075, .10, cfg.plates ? mSteel : mJk2), sx * .150, .755, .225, .25, 0, 0)); // knee pad
    R.add(seg([sx * .145, .73, .19], [sx * .135, .40, .15], .072, mPants));      // calf
    R.add(put(box(.11, .10, .17, matte('#121214', .88, .08)), sx * .135, .35, .16)); // boot ankle
    R.add(put(box(.115, .07, .16, matte('#121214', .88, .08)), sx * .135, .315, .25)); // boot toe
    R.add(put(box(.12, .028, .30, matte('#3a3a40', .9, .1)), sx * .135, .287, .19)); // sole
    R.add(put(box(.095, .13, .035, mJk2), sx * .135, .50, .205, .12, 0, 0)); // shin plate
    if (cfg.neon) R.add(put(box(.012, .012, .30, mNeon), sx * .19, .50, .16));   // calf strip
  }
  const T = new THREE.Group(); T.position.set(0, 1.00, -.01); T.rotation.x = -.12; G.add(T);
  T.add(put(cyl(.14, .155, .18, mPants, 12), 0, .01, 0));                        // hips
  const body = cyl(.225, .195, .44, mJk, 14); body.scale.set(1.12, 1, .76); T.add(put(body, 0, .31, 0));
  const hem = cyl(.205, .215, .07, mJk2, 14); hem.scale.set(1.1, 1, .78); T.add(put(hem, 0, .10, 0));
  const chest = cyl(.20, .215, .10, mJk2, 14); chest.scale.set(1.1, 1, .78); T.add(put(chest, 0, .50, 0));
  T.add(put(box(.02, .40, .02, mSteel), 0, .31, .162));                          // zip
  const collar = cyl(.115, .155, .10, mJk2, 12); collar.scale.set(1.05, 1, .9); T.add(put(collar, 0, .57, -.01));
  T.add(put(cyl(.062, .07, .12, matte('#2a2a30', .8, .1), 12), 0, .63, -.01));   // neck
  for (const sx of [-1, 1]) {
    T.add(put(sph(.10, mJk2), sx * .205, .46, -.005));                           // shoulder
    T.add(seg([sx * .21, .46, -.005], [sx * .285, .22, .16], .078, mJk));        // sleeve upper
    T.add(seg([sx * .285, .22, .16], [sx * .268, -.01, .40], .062, mJk));        // sleeve fore
    T.add(put(cyl(.068, .068, .05, mJk2, 14), sx * .268, -.005, .385, 1.1, 0, 0)); // cuff
    T.add(put(box(.075, .075, .11, matte('#141416', .85, .08)), sx * .268, -.02, .44)); // glove
    if (cfg.neon) T.add(put(box(.013, .17, .013, mNeon), sx * .183, .31, -.078)); // back piping
    if (cfg.neon === 'heavy') T.add(put(box(.011, .24, .011, mNeon), sx * .268, .20, .16));
  }
  if (cfg.plates) for (const sx of [-1, 1]) T.add(put(box(.14, .05, .17, mSteel), sx * .20, .50, -.005, 0, 0, -.28));
  // helmet: shell + visor + rim + chin bar + spoiler
  const head = new THREE.Group(); head.position.set(0, .74, -.02); T.add(head);
  const shellMat = cfg.helmet === 'chrome' ? mChrome : cfg.helmet === 'steel' ? mSteel : cfg.helmet === 'ring' ? M({ color: 0x0c0c0d, metalness: .4, roughness: .3 }) : mJk2;
  const shell = sph(.17, shellMat, 26); shell.scale.set(1, 1.04, 1.06); head.add(put(shell, 0, .02, 0));
  { const vg = new THREE.CylinderGeometry(.174, .174, .115, 26, 1, true, -Math.PI * .40, Math.PI * .80);
    const vm = M({ color: 0x08080a, metalness: .85, roughness: .07, envMapIntensity: 1.4, side: THREE.DoubleSide });
    head.add(put(new THREE.Mesh(vg, vm), 0, .035, 0)); }
  { const cg = new THREE.CylinderGeometry(.172, .168, .055, 26, 1, true, -Math.PI * .34, Math.PI * .68);
    head.add(put(new THREE.Mesh(cg, cfg.helmet === 'ring' ? mSteel : mChrome), 0, -.055, 0)); }
  head.add(put(tor(.168, .014, cfg.helmet === 'ring' ? mNeon : mSteel, 26), 0, .005, 0, Math.PI / 2, 0, 0));
  head.add(put(box(.20, .05, .085, cfg.helmet === 'ring' ? mSteel : mChrome), 0, -.065, .075, .12, 0, 0));
    if (cfg.plates) for (const sx of [-1, 1]) head.add(put(cyl(.018, .018, .01, mChrome), sx * .10, .05, .14, Math.PI / 2, 0, 0));
  // LOCKER wrapped on the jacket back
  const wm = curvedWordmark(cfg.word, .22, .15, .40); wm.position.set(0, .315, -.163); T.add(wm);

  G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return G;
}

scene.add(build(CFG[VAR]));
renderer.render(scene, camera);
window.__studio = { var: VAR, name: CFG[VAR].name, tris: renderer.info.render.triangles, calls: renderer.info.render.calls };
window.__ready = true;
;
window.__ready = true;
lls: renderer.info.render.calls };
window.__ready = true;
;
window.__ready = true;
