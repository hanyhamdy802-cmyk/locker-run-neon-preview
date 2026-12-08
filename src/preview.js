import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/* viewer mode: ?parts=<folder> shows the stitched model with no HUD, no captions, no pose buttons */
const PARTS = new URLSearchParams(location.search).get('parts');
const VIEW = !!PARTS;
const cv = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0d14);
scene.fog = new THREE.Fog(0x0b0d14, 9, 26);
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 100);
camera.position.set(2.1, 1.55, 2.4);

scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x2a1a12, .55));
const key = new THREE.DirectionalLight(0xffe2c4, 2.1); key.position.set(2.4, 4.2, 2.2); scene.add(key);
const rim = new THREE.PointLight(0xffb070, 22, 9, 2); rim.position.set(-1.6, 2.0, -1.8); scene.add(rim);
const fill = new THREE.PointLight(0x6f8bff, 8, 9, 2); fill.position.set(1.9, 1.2, -1.4); scene.add(fill);

/* ground: a one-metre grid so the size reads, plus a dark pad */
const grid = new THREE.GridHelper(12, 12, 0x33405c, 0x1b2233); grid.position.y = 0.001; scene.add(grid);
const pad = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x151a26, roughness: .95 }));
pad.position.y = 0.0005; scene.add(pad);

/* board (same proportions as the game: 0.228 m x 0.94 m) */
const DECK_TOP = 0.088;
const board = new THREE.Group(); scene.add(board);
const deckMat = new THREE.MeshStandardMaterial({ color: 0xff6a00, roughness: .55, flatShading: true });
const gripMat = new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: .9, flatShading: true });
const steelMat = new THREE.MeshStandardMaterial({ color: 0x9aa3b2, roughness: .45, metalness: .6, flatShading: true });
const wheelMat = new THREE.MeshStandardMaterial({ color: 0xf2e6c8, roughness: .6, flatShading: true });
{
  const d = new THREE.Mesh(new THREE.BoxGeometry(.228, .022, .94), deckMat); d.position.y = DECK_TOP - .011; board.add(d);
  const g = new THREE.Mesh(new THREE.BoxGeometry(.222, .004, .93), gripMat); g.position.y = DECK_TOP - .0002; board.add(g);
  for (const z of [-.33, .33]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(.16, .03, .05), steelMat); t.position.set(0, DECK_TOP - .045, z); board.add(t);
    for (const x of [-.105, .105]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.036, .036, .034, 14), wheelMat); w.rotation.z = Math.PI / 2; w.position.set(x, DECK_TOP - .075, z); board.add(w); }
  }
}

/* rider */
const rig = new THREE.Group(); scene.add(rig);
const leanG = new THREE.Group(); rig.add(leanG);
const RIDE_POSE = { ru: .30, rl: .10, rf: .90 };   /* solved so both soles are level and flat on the deck */
const qR = new THREE.Quaternion(), eR = new THREE.Euler(), qT = new THREE.Quaternion();
let bones = {}, model = null, mixer = null, acts = {}, rideW = 0, cur = 'ride';
const st = { lean: 0, pitch: 0, fall: 0, hop: 0, hopT: -1, hopH: .42 };
const hud = document.getElementById('st');

const STATES = [
  ['ride', 'ركوب Ride'], ['push', 'دفعة Push'], ['ollie', 'نط Ollie'], ['high', 'نط عالي High'],
  ['leanL', 'ميل شمال Lean L'], ['leanR', 'ميل يمين Lean R'], ['slide', 'انزلاق Powerslide'],
  ['idle', 'وقوف Idle'], ['crash', 'وقعة Crash'], ['getup', 'نهوض Get up']
];
const btns = document.getElementById('btns');
if (VIEW) { for (const id of ['t', 'lg', 'hud']) { const el = document.getElementById(id); if (el) el.style.display = 'none'; } }
else for (const [k, label] of STATES) {
  const b = document.createElement('button'); b.textContent = label; b.dataset.k = k;
  b.onclick = () => setState(k); btns.appendChild(b);
}
function setState(k) {
  cur = k;
  [...btns.children].forEach(b => b.classList.toggle('on', b.dataset.k === k));
  const fade = (a) => { for (const n in acts) { if (!acts[n]) continue; if (n === a) acts[n].reset().setEffectiveWeight(1).play(); else acts[n].stop(); } };
  if (k === 'ride' || k === 'leanL' || k === 'leanR' || k === 'slide') fade('skate');
  else if (k === 'push') fade('push');
  else if (k === 'idle') fade('idle');
  else if (k === 'ollie') { acts.jump.timeScale = 1; fade('jump'); st.hopT = 0; st.hopH = .42; }
  else if (k === 'high') { acts.jump.timeScale = 1.45; fade('jump'); st.hopT = 0; st.hopH = .72; }
  else if (k === 'crash') { st.fall = 1; fade(''); }
  else if (k === 'getup') { st.fall = 0; fade('idle'); }
  const used = { ride: 'SkateIdle', push: 'SkateKickPush', ollie: 'Jump', high: 'Jump', leanL: 'SkateIdle + lean', leanR: 'SkateIdle + lean', slide: 'SkateIdle + pose', idle: 'Idle', crash: 'procedural fall', getup: 'Idle + rise' }[k];
  if (VIEW) return;
  hud.textContent = 'الحركة: ' + used + (k === 'slide' || k === 'crash' || k === 'getup' || k === 'leanL' || k === 'leanR' ? '  ·  مفيش clip مستقل، وضعية مولّدة بالكود' : '');
}
setState('ride');

const onGltf = gltf => {
  model = gltf.scene;
  const b0 = new THREE.Box3().setFromObject(model); const h0 = b0.max.y - b0.min.y;
  model.scale.setScalar(1.62 / h0); model.rotation.y = Math.PI * 1.5; model.updateMatrixWorld(true);
  model.traverse(o => { if (o.isMesh && o.material) { o.material.emissive = new THREE.Color(0x241d20); o.material.emissiveIntensity = .4; } });
  leanG.add(model);
  /* brand: LOCKER orange hoodie, light sneakers (same mask as the game) */
  { const bbox = new THREE.Box3(); model.traverse(o => { if (o.isMesh && o.geometry) { o.geometry.computeBoundingBox(); bbox.union(o.geometry.boundingBox.clone()); } });
    const LY = bbox.min.y + (bbox.max.y - bbox.min.y) * .56;
    model.traverse(o => { if (!o.isMesh || !o.material || !o.material.map) return; const mm = o.material;
      mm.onBeforeCompile = sh => { sh.uniforms.uLY = { value: LY };
        sh.vertexShader = 'varying float vLY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vLY = position.y;');
        sh.fragmentShader = 'varying float vLY;\nuniform float uLY;\n' + sh.fragmentShader.replace('#include <map_fragment>',
          '#include <map_fragment>\n  float _lum = dot(diffuseColor.rgb, vec3(.299, .587, .114));\n  if (vLY > uLY && vLY < uLY + .78 && _lum < .34) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .26, .02), .78);\n  else if (vLY < uLY - .95) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.90, .91, .93), .75);'); };
      mm.flatShading = true; mm.needsUpdate = true; });
  }
  /* bones */
  const find = n => { let b = null; model.traverse(o => { if (o.isBone && o.name.endsWith(n)) b = o; }); return b; };
  bones = { ru: find('RightUpLeg'), rl: find('RightLeg'), rf: find('RightFoot'), lu: find('LeftUpLeg'), ll: find('LeftLeg'), lf: find('LeftFoot'), head: find('Head'), sp1: find('Spine1'), sp2: find('Spine2') };
  /* kit: black cap, black backpack with a white L, LOCKER on the chest */
  { const dark = new THREE.MeshStandardMaterial({ color: 0x14151b, roughness: .78, metalness: .04, flatShading: true });
    const put = (bone, geo, mat, x, y, z) => { if (!bone) return null; const ws = bone.getWorldScale(new THREE.Vector3()).x || 1; const me = new THREE.Mesh(geo, mat); me.scale.setScalar(1 / ws); me.position.set(x / ws, y / ws, z / ws); bone.add(me); return me; };
    put(bones.head, new THREE.SphereGeometry(.118, 16, 10, 0, Math.PI * 2, 0, Math.PI * .55), dark, 0, .095, 0);
    put(bones.head, new THREE.BoxGeometry(.21, .02, .14), dark, 0, .088, .10);
    put(bones.sp1, new THREE.BoxGeometry(.26, .30, .15), dark, 0, .05, -.16);
    const mark = (txt, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.clearRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = 'bold ' + Math.round(h * .82) + 'px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h * .54); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
    put(bones.sp1, new THREE.PlaneGeometry(.13, .13), new THREE.MeshBasicMaterial({ map: mark('L', 64, 64), transparent: true, depthWrite: false }), 0, .05, -.245);
    put(bones.sp2, new THREE.PlaneGeometry(.19, .047), new THREE.MeshBasicMaterial({ map: mark('LOCKER', 256, 64), transparent: true, depthWrite: false }), 0, .06, .088);
  }
  /* clips */
  mixer = new THREE.AnimationMixer(model);
  const clip = n => gltf.animations.find(a => a.name === n);
  const first = re => gltf.animations.find(a => re.test(a.name)) || gltf.animations[0];
  const mk = (n, ts = 1) => { const c = clip(n) || (/skate/i.test(n) ? first(/run|sprint|walk/i) : null); if (!c) return null; c.tracks = c.tracks.filter(t => !/\.position$/.test(t.name)); const a = mixer.clipAction(c); a.timeScale = ts; return a; };
  acts = { skate: mk('SkateIdle'), push: mk('SkateKickPush'), jump: mk('Jump'), idle: mk('Idle') };
  for (const k in acts) if (acts[k]) acts[k].setEffectiveWeight(0);
  setState('ride');
  window.__pv = { ready: true, clips: gltf.animations.map(a => a.name), bones: Object.keys(bones).filter(k => bones[k]), setState, setYaw: v => { yaw = v; auto = false; } };
};
const onErr = e => { hud.textContent = '\u062e\u0637\u0623 \u0641\u064a \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0645\u0648\u062f\u064a\u0644: ' + (e && e.message || e); window.__pv = { ready: false, err: String(e) }; };
/* part-stitched model: ?parts=<folder under ./models/> fetches manifest.json, concatenates the
   parts, checks the assembled bytes and their SHA-256 against the manifest, and only then parses.
   Used for models too large for the browser's file upload (see HANDOVER.md). */
const gl = new GLTFLoader();
async function assemble(prefix) {
  const man = await (await fetch('./models/' + prefix + '/manifest.json', { cache: 'no-store' })).json();
  const bufs = [];
  for (const name of man.parts) bufs.push(await (await fetch('./models/' + prefix + '/' + name, { cache: 'no-store' })).arrayBuffer());
  const total = bufs.reduce((n, b) => n + b.byteLength, 0);
  if (total !== man.bytes) throw new Error('assembled ' + total + ' bytes, manifest says ' + man.bytes);
  const out = new Uint8Array(total); let o = 0;
  for (const b of bufs) { out.set(new Uint8Array(b), o); o += b.byteLength; }
  const dig = await crypto.subtle.digest('SHA-256', out);
  const hex = [...new Uint8Array(dig)].map(x => x.toString(16).padStart(2, '0')).join('');
  window.__pvStitch = { bytes: total, sha256: hex, parts: bufs.length, match: hex === man.sha256 };
  if (hex !== man.sha256) throw new Error('sha256 ' + hex + ' != manifest ' + man.sha256);
  return out.buffer;
}
if (PARTS) assemble(PARTS).then(buf => gl.parse(buf, './models/', onGltf, onErr)).catch(e => { hud.textContent = '\u0641\u0634\u0644 \u062a\u062c\u0645\u064a\u0639 \u0627\u0644\u0623\u062c\u0632\u0627\u0621: ' + e.message; window.__pv = { ready: false, err: String(e && e.message || e) }; });
else gl.load('./models/player.glb', onGltf, undefined, onErr);

/* orbit */
let yaw = 3.64, pitch = .16, dist = 3.5, drag = false, px = 0, py = 0, auto = true, lastT = performance.now();
cv.addEventListener('pointerdown', e => { drag = true; auto = false; px = e.clientX; py = e.clientY; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointerup', e => { drag = false; });
cv.addEventListener('pointermove', e => { if (!drag) return; yaw -= (e.clientX - px) * .008; pitch = Math.max(-.15, Math.min(.9, pitch + (e.clientY - py) * .005)); px = e.clientX; py = e.clientY; });
cv.addEventListener('wheel', e => { dist = Math.max(1.4, Math.min(6.5, dist + e.deltaY * .0016)); e.preventDefault(); }, { passive: false });

const TGT = new THREE.Vector3(0, 0.88, 0);
function tick(now) {
  const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
  if (auto) yaw += dt * .35;
  /* state targets */
  const tgtRide = (cur === 'ride' || cur === 'leanL' || cur === 'leanR' || cur === 'slide') ? 1 : 0;
  rideW += (tgtRide - rideW) * Math.min(1, dt * 7);
  const leanT = cur === 'leanL' ? -.34 : cur === 'leanR' ? .34 : 0;
  const pitchT = cur === 'slide' ? .5 : 0;
  st.lean += (leanT - st.lean) * Math.min(1, dt * 8);
  st.pitch += (pitchT - st.pitch) * Math.min(1, dt * 8);
  if (mixer) mixer.update(dt);
  /* ride stance: plant both soles on the deck */
  if (bones.ru && rideW > .002) for (const k in RIDE_POSE) { const b = bones[k]; if (!b) continue;
    qR.setFromEuler(eR.set(RIDE_POSE[k], 0, 0)); qT.copy(b.quaternion).multiply(qR); b.quaternion.slerp(qT, rideW); }
  leanG.rotation.z = st.lean; leanG.rotation.x = st.pitch;
  /* crash / get up */
  const fallT = st.fall;
  rig.rotation.x = -1.15 * fallT; rig.position.y = -0.34 * fallT;
  /* hop */
  if (st.hopT >= 0) { st.hopT += dt; const p = Math.min(1, st.hopT / .76); rig.position.y += st.hopH * 4 * p * (1 - p); if (p >= 1) st.hopT = -1; }
  /* deck under the lowest sole */
  model && model.updateMatrixWorld(true);
  if (bones.lf && bones.rf) { const y1 = bones.lf.getWorldPosition(new THREE.Vector3()).y, y2 = bones.rf.getWorldPosition(new THREE.Vector3()).y;
    board.position.y = Math.min(y1, y2) - DECK_TOP - .012; }
  board.rotation.z = st.lean * .5;
  const cx = TGT.x + Math.sin(yaw) * Math.cos(pitch) * dist, cz = TGT.z + Math.cos(yaw) * Math.cos(pitch) * dist, cy = TGT.y + Math.sin(pitch) * dist;
  camera.position.lerp(new THREE.Vector3(cx, cy, cz), .25); camera.lookAt(TGT);
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
requestAnimationFrame(tick);
