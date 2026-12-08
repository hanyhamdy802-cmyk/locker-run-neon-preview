import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

const Q = new URLSearchParams(location.search);
const FILE = Q.get('f') || 'Worker_Male'; const TINT = Q.get('tint') === '1';
const W = +(Q.get('w') || 1200), H = +(Q.get('h') || 1500);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.04;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
{ const c = document.createElement('canvas'); c.width = 8; c.height = 512; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#3a3a40'); g.addColorStop(.52, '#1d1d21'); g.addColorStop(1, '#0c0c0d');
  x.fillStyle = g; x.fillRect(0, 0, 8, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
const camera = new THREE.PerspectiveCamera(34, W / H, .1, 60);
scene.add(new THREE.HemisphereLight(0x9aa3b2, 0x0c0c0d, .55));
const key = new THREE.DirectionalLight(0xfff2e2, 2.6); key.position.set(-2.1, 3.1, -2.3); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; scene.add(key);
const fill = new THREE.DirectionalLight(0xa8c0e0, .8); fill.position.set(2.9, 1.5, -1.4); scene.add(fill);
const rim = new THREE.DirectionalLight(0xff7a1f, 2.0); rim.position.set(-1.3, 2.5, 2.7); scene.add(rim);
const gr = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: .92 }));
gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; scene.add(gr);

new FBXLoader().load(`./models/${FILE}.fbx`, obj => {
  obj.updateMatrixWorld(true);
  const b0 = new THREE.Box3().setFromObject(obj); const h0 = b0.max.y - b0.min.y;
  const s = (1.78 / h0) * .63; /* skinned meshes report a bind-pose box smaller than the drawn body, measured on screen */ obj.scale.setScalar(s); obj.updateMatrixWorld(true);
  const b1 = new THREE.Box3().setFromObject(obj);
  obj.position.set(-(b1.min.x + b1.max.x) / 2, -b1.min.y, -(b1.min.z + b1.max.z) / 2);
  const size = { y: h0 * s };
  obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) { o.material.envMapIntensity = .5;
    if (TINT) { const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) { if (!m || !m.color) continue; const c = m.color.clone(); const hsl = {}; c.getHSL(hsl);
        if (hsl.s > .12) c.setHSL(.06, .9, Math.min(.6, Math.max(.36, hsl.l))); else c.setHSL(.08, .04, hsl.l < .4 ? .12 : .9);
        m.color.copy(c); m.needsUpdate = true; } } } } });
  scene.add(obj);
  const clips = (obj.animations || []).map(a => a.name + ':' + a.duration.toFixed(2));
  if (obj.animations && obj.animations.length) { const mx = new THREE.AnimationMixer(obj); mx.clipAction(obj.animations[0]).play(); mx.update(0.001); }
  camera.position.set(1.62, 1.52, -2.92); camera.lookAt(0, .84, 0);
  renderer.render(scene, camera);
  let tris = 0; obj.traverse(o => { if (o.isMesh && o.geometry && o.geometry.index) tris += o.geometry.index.count / 3; else if (o.isMesh && o.geometry) tris += o.geometry.attributes.position.count / 3; });
  window.__studio = { file: FILE, tris: Math.round(tris), clips: clips.length, clipNames: clips.slice(0, 8), height: +size.y.toFixed(2), drawCalls: renderer.info.render.calls };
  window.__ready = true;
}, undefined, e => { window.__err = String(e); window.__ready = true; });
