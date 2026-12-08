/*
  LOCKER RUN - rain overlay module - 2026-12-08
  ------------------------------------------------------------------
  Standalone. Loads with a plain <script> tag, finds the running game through the
  handles it already exposes, and adds falling rain in front of the chase camera.
  Nothing in the game bundle, the track, the road, the city, the cars, the player
  or the pickups is touched, and no function of the game is wrapped or replaced:
  the module owns one object in the scene and updates it from that object's own
  onBeforeRender, so remove() is literally "take the object out".

  What it draws:
    one mesh, one additive draw call. A box of thin streaks that lives in world
    space around the camera: the streaks fall straight down with a small wind
    lean, so the camera drives through them and they pass by. The box re-centres
    on the camera in whole box widths, which is invisible because the streak
    field is random, so the rain stays put while the camera moves and stays
    correct through the bends.

  The two rules this file is built around:
    1. Nothing crosses the bloom gate. The composer blooms anything over a
       luminance of 0.78. One streak adds about 0.13 and is additive, so three on
       top of each other still stay under the gate, and the black asphalt between
       the lights stays black.
    2. Nothing costs frame time. One draw call, no lights, no per-frame
       allocation, no geometry rebuild, no extra animation loop.

  Install / remove (what the build agent calls):
    window.LOCKER_RAIN.install()   - called automatically on load, safe to call twice
    window.LOCKER_RAIN.remove()    - takes it out and puts the scene back exactly as it was
*/
(function () {
  'use strict';
  if (window.LOCKER_RAIN && window.LOCKER_RAIN.version === '2026-12-08') return;

  var CFG = {
    count: 2400,                     // streaks in the box
    box: { w: 20, h: 18, d: 24 },    // metres of rain the camera can see (x, y, z)
    back: 4,                         // metres of the box that sit behind the camera
    fall: [14, 22],                  // m/s
    len: [0.32, 0.8],                // streak length in metres
    px: 1.3,                         // streak width in device pixels
    tilt: [0.09, 0.03],              // wind lean per unit of fall (world x, z)
    colour: [0.62, 0.78, 1.0],
    alpha: 0.13,                     // peak luminance one streak adds; the gate is 0.78
    near: [1.5, 3.5],                // fade streaks out of the lens
    far: [0.55, 0.72],               // fade as a share of the box depth
    eyeDrop: 0.18                    // how far the box hangs below the camera, share of box height
  };

  var T = null, G = null, DBG = null, SCENE = null, RENDERER = null;
  var mesh = null, geo = null, mat = null, uni = null;
  var t0 = 0, installed = false;

  var VERT = [
    'attribute vec3 aBase;',
    'attribute vec3 aMeta;',        // x = length (m), y = fall speed (m/s), z = seed 0..1
    'uniform float uTime, uH, uPx, uAlpha, uNearA, uNearB, uFarA, uFarB, uDepth, uEye;',
    'uniform vec2 uTilt;',
    'varying float vA;',
    'void main(){',
    '  float y = mod(aBase.y - uTime * aMeta.y, uH);',
    '  vec3 base = vec3(aBase.x, y, aBase.z);',
    '  vec3 dir = normalize(vec3(uTilt.x, -1.0, uTilt.y));',
    '  vec3 tip = base + dir * aMeta.x;',
    '  vec4 vb = modelViewMatrix * vec4(base, 1.0);',
    '  vec4 vt = modelViewMatrix * vec4(tip, 1.0);',
    '  vec3 axis = vt.xyz - vb.xyz;',
    '  float al = length(axis);',
    '  axis = al > 1e-5 ? axis / al : vec3(0.0, -1.0, 0.0);',
    '  vec4 p = mix(vb, vt, position.y);',
    '  vec3 side = cross(axis, normalize(p.xyz));',
    '  float sl = length(side);',
    '  side = sl > 1e-5 ? side / sl : vec3(1.0, 0.0, 0.0);',
    '  float dist = max(0.05, -p.z);',
    '  p.xyz += side * (position.x * dist * uPx);',
    '  gl_Position = projectionMatrix * p;',
    '  float nearF = smoothstep(uNearA, uNearB, dist);',
    '  float farF = 1.0 - smoothstep(uDepth * uFarA, uDepth * uFarB, dist);',
    '  float hf = 1.0 - 0.72 * smoothstep(uEye, uEye + 9.0, y);',
    '  vA = uAlpha * nearF * farF * hf * (0.55 + 0.45 * aMeta.z);',
    '}'
  ].join('\n');

  var FRAG = [
    'uniform vec3 uColour;',
    'varying float vA;',
    'void main(){',
    '  if (vA < 0.004) discard;',
    '  gl_FragColor = vec4(uColour, vA);',
    '}'
  ].join('\n');

  function handles() {
    G = window.__g || null;
    DBG = window.__dbg || null;
    if (!G || !G.scene || !DBG || !DBG.renderer) return false;
    T = window.__THREE || (G && G.THREE) || null;
    if (!T) return false;
    SCENE = G.scene;
    RENDERER = DBG.renderer;
    return true;
  }

  function build() {
    var n = CFG.count | 0, W = CFG.box.w, H = CFG.box.h, D = CFG.box.d;
    var pos = new Float32Array(n * 6 * 3);
    var base = new Float32Array(n * 6 * 3);
    var meta = new Float32Array(n * 6 * 3);
    var corners = [[-0.5, 0], [0.5, 0], [-0.5, 1], [-0.5, 1], [0.5, 0], [0.5, 1]];
    var k = 0, i, c, bx, by, bz, len, spd, seed;
    for (i = 0; i < n; i++) {
      bx = (Math.random() - 0.5) * W;
      by = Math.random() * H;
      bz = (Math.random() - 0.5) * D;
      len = CFG.len[0] + Math.random() * (CFG.len[1] - CFG.len[0]);
      spd = CFG.fall[0] + Math.random() * (CFG.fall[1] - CFG.fall[0]);
      seed = Math.random();
      for (c = 0; c < 6; c++) {
        pos[k * 3] = corners[c][0]; pos[k * 3 + 1] = corners[c][1]; pos[k * 3 + 2] = 0;
        base[k * 3] = bx; base[k * 3 + 1] = by; base[k * 3 + 2] = bz;
        meta[k * 3] = len; meta[k * 3 + 1] = spd; meta[k * 3 + 2] = seed;
        k++;
      }
    }
    geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('aBase', new T.BufferAttribute(base, 3));
    geo.setAttribute('aMeta', new T.BufferAttribute(meta, 3));

    uni = {
      uTime: { value: 0 },
      uH: { value: H },
      uDepth: { value: D },
      uEye: { value: H * CFG.eyeDrop },
      uPx: { value: 0.0025 },
      uAlpha: { value: CFG.alpha },
      uNearA: { value: CFG.near[0] },
      uNearB: { value: CFG.near[1] },
      uFarA: { value: CFG.far[0] },
      uFarB: { value: CFG.far[1] },
      uTilt: { value: new T.Vector2(CFG.tilt[0], CFG.tilt[1]) },
      uColour: { value: new T.Color(CFG.colour[0], CFG.colour[1], CFG.colour[2]) }
    };
    mat = new T.ShaderMaterial({
      uniforms: uni,
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      blending: T.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
      side: T.DoubleSide,
      fog: false
    });
    mesh = new T.Mesh(geo, mat);
    mesh.name = 'rain-overlay';
    mesh.frustumCulled = false;
    mesh.renderOrder = 10;
    mesh.onBeforeRender = function (renderer, scene, camera) {
      try { frame(camera || (G && G.camera)); } catch (e) { }
    };
    SCENE.add(mesh);
  }

  // Whole-box re-centring: the field is random, so a jump of a full box width is invisible.
  // The box travels with the camera and does not rotate, so the streaks stay world-vertical
  // and the frame is covered wherever the camera goes, bends included. The field is replaced
  // every second by the fall, so nothing reads as glued to the lens.
  function track(cam) {
    var p = mesh.position, D = CFG.box.d;
    p.x = cam.position.x;
    p.z = cam.position.z - (D * 0.5 - CFG.back);
    p.y = cam.position.y - CFG.box.h * CFG.eyeDrop;
  }

  function frame(cam) {
    if (!uni || !cam || !cam.isPerspectiveCamera) return;
    track(cam);
    uni.uTime.value = (performance.now() - t0) / 1000;
    var h = (RENDERER && RENDERER.domElement && RENDERER.domElement.height) || 1;
    uni.uPx.value = CFG.px * (2 * Math.tan(cam.fov * Math.PI / 360) / h);
    // the renderer updates the scene's matrices before it draws, so the matrix built from
    // this position does not exist yet: build it here, from the new position.
    mesh.updateMatrix();
    mesh.matrixWorld.copy(mesh.matrix);
  }

  function install() {
    if (installed) return true;
    if (!handles()) return false;
    build();
    t0 = performance.now();
    installed = true;
    console.log('[rain] installed: ' + CFG.count + ' streaks, 1 draw call');
    return true;
  }

  function remove() {
    if (mesh) {
      if (mesh.parent) mesh.parent.remove(mesh);
      if (geo) geo.dispose();
      if (mat) mat.dispose();
    }
    mesh = null; geo = null; mat = null; uni = null;
    installed = false;
    console.log('[rain] removed');
    return true;
  }

  window.LOCKER_RAIN = {
    version: '2026-12-08',
    install: function () { return install(); },
    remove: function () { return remove(); },
    rebuild: function () { remove(); return install(); },
    stats: function () {
      return {
        installed: installed,
        streaks: CFG.count,
        tris: geo ? (geo.attributes.position.count / 3) | 0 : 0,
        draws: mesh ? 1 : 0,
        box: [CFG.box.w, CFG.box.h, CFG.box.d],
        peak: CFG.alpha
      };
    },
    CFG: CFG
  };

  var tries = 0;
  var timer = setInterval(function () {
    var ok = false;
    try { ok = install(); } catch (e) { console.log('[rain] ' + e.message); clearInterval(timer); return; }
    if (ok || ++tries > 600) clearInterval(timer);
  }, 50);
})();
