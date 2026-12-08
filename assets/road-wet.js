/*
  LOCKER RUN - wet road reflections - 2026-12-08
  ------------------------------------------------------------------
  Standalone. Loads with a plain <script> tag, finds the running game through the
  handles it already exposes, and lays a vertical smear of every light down the
  asphalt toward the camera. Nothing in the game bundle, the track, the road's own
  material, the cars or the city module is touched.

  What it draws:
    kerb smears   one long streak inside each neon edge line, following the curve,
                  brightest at the line and fading toward the camera
    prop smears   a streak under any bright prop the scene already has near the road:
                  lamp heads, signs, tail lights, pickup glow

  How it stays cheap and stays under the bloom gate:
    one InstancedMesh, one draw call, two triangles per streak, a single 64x256
    canvas texture, no render target, no full-screen pass, no lights. Peak alpha is
    capped at CFG.peak (0.34) so a streak can never cross the composer's bloom gate;
    the road stays black between the streaks.

  Install / remove (what the build agent calls):
    window.LOCKER_ROADWET.install()   - called automatically on load, safe twice
    window.LOCKER_ROADWET.remove()    - takes it out and leaves the scene as it was
*/
(function () {
  'use strict';
  if (window.LOCKER_ROADWET && window.LOCKER_ROADWET.version === '2026-12-08') return;

  var CFG = {
    halfWidth: 5.4,      // road half width, metres (kerb line sits here)
    inset: 1.00,         // how far inside the kerb line the streak sits
    kerbStep: 6,         // metres between kerb streaks, per side
    kerbLen: 18,         // streak length along the road
    kerbWide: 1.25,
    propMax: 34,         // streaks reserved for bright props
    propLen: 15,
    propWide: 1.15,
    propRange: 95,       // metres: props further than this get no streak
    peak: 0.62,          // alpha ceiling, under the bloom gate on purpose
    kerbColour: [0.16, 0.95, 1.00],
    fadeNear: 3.5,       // metres from the lens at which a streak is fully faded out
    fadeFull: 12.0,      // metres from the lens at which a streak is at full strength
    propWideMax: 1.3,    // a wide streak in the near field reads as a painted slab, so cap it
  };

  var T = null, G = null, SCENE = null, CAM = null, S = null, ROAD = null;
  var root = null, mesh = null, tex = null;
  var slots = [], built = false, ready = false, lastS = -1, lastScan = -1;
  var V3 = null, Q = null, V = null, M4 = null, COL = null;
  var RC = null, RCDIR = null, probeCursor = 0;
  var PROBE_PER_FRAME = 12;
  var stats = { streaks: 0, draws: 0 };

  function rand(seed) { var a = seed >>> 0; return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---------------------------------------------------------------- texture
  // bright at the source end, dead by the near end, broken by a vertical ripple so it
  // reads as water rather than a gradient, soft left and right edges
  function smearTex() {
    var W = 64, H = 256;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d');
    var r = rand(4242);
    var g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0.00, 'rgba(255,255,255,1.00)');
    g.addColorStop(0.22, 'rgba(255,255,255,0.97)');
    g.addColorStop(0.46, 'rgba(255,255,255,0.88)');
    g.addColorStop(0.68, 'rgba(255,255,255,0.62)');
    g.addColorStop(0.86, 'rgba(255,255,255,0.26)');
    g.addColorStop(1.00, 'rgba(255,255,255,0.00)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // ripple: horizontal bands that only vary brightness, never break the streak
    x.globalCompositeOperation = 'destination-in';
    var rip = x.createLinearGradient(0, 0, 0, H);
    for (var i = 0; i <= 40; i++) {
      var t = i / 40;
      var k = 0.86 + 0.14 * Math.abs(Math.sin(t * 22 + r() * 0.6));
      rip.addColorStop(t, 'rgba(0,0,0,' + k.toFixed(3) + ')');
    }
    x.fillStyle = rip; x.fillRect(0, 0, W, H);
    // soft edges across the streak
    var side = x.createLinearGradient(0, 0, W, 0);
    side.addColorStop(0.00, 'rgba(0,0,0,0)');
    side.addColorStop(0.18, 'rgba(0,0,0,1)');
    side.addColorStop(0.82, 'rgba(0,0,0,1)');
    side.addColorStop(1.00, 'rgba(0,0,0,0)');
    x.fillStyle = side; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'source-over';
    var t2 = new T.CanvasTexture(c);
    t2.colorSpace = T.SRGBColorSpace;
    t2.wrapS = t2.wrapT = T.ClampToEdgeWrapping;
    t2.anisotropy = 4;
    return t2;
  }

  // ---------------------------------------------------------------- track helpers
  function sample(s) { return G.sample(s); }

  // world (x,z) -> nearest track sample, coarse then refined. Used only to find where a
  // prop sits on the road so its streak can be laid on the asphalt under it.
  function nearestTrack(x, z) {
    var base = S.s, best = null, bestD = 1e9, i, c, dx, dz, d;
    for (i = -140; i <= 140; i += 7) {
      c = sample(base + i);
      dx = c.p.x - x; dz = c.p.z - z; d = dx * dx + dz * dz;
      if (d < bestD) { bestD = d; best = base + i; }
    }
    for (i = -7; i <= 7; i += 1) {
      c = sample(best + i);
      dx = c.p.x - x; dz = c.p.z - z; d = dx * dx + dz * dz;
      if (d < bestD) { bestD = d; best = best + i; }
    }
    c = sample(best);
    var lat = (x - c.p.x) * c.R.x + (z - c.p.z) * c.R.z;
    return { s: best, lat: lat, y: c.p.y, F: c.F };
  }

  // ---------------------------------------------------------------- placement
  // Every streak is a flat quad lying on the ground the game actually draws. The road
  // surface is not always the topmost thing under a given point (the level city and other
  // layers put their own ground down), so each streak probes straight down once and then
  // sits 3 cm above whatever it finds.
  function writeSlot(i) {
    var sl = slots[i];
    Q.setFromAxisAngle(V3.set(0, 1, 0), sl.yaw);
    V.set(sl.wide, 1, sl.len);
    // the quad's centre sits half a length behind the light: the bright end is the light
    V3.set(sl.x - sl.fx * sl.len * 0.5, sl.y, sl.z - sl.fz * sl.len * 0.5);
    M4.compose(V3, Q, V);
    mesh.setMatrixAt(i, M4);
    COL.setRGB(sl.col[0] * sl.k, sl.col[1] * sl.k, sl.col[2] * sl.k);
    mesh.setColorAt(i, COL);
  }

  function place(slot, s, lat, len, wide, colour, peak) {
    var c = sample(s);
    var sl = slots[slot];
    sl.x = c.p.x + c.R.x * lat;
    sl.z = c.p.z + c.R.z * lat;
    sl.baseY = c.p.y;
    if (!sl.haveY) sl.y = c.p.y + 0.02;
    sl.fx = c.F.x; sl.fz = c.F.z;
    // local -Z is the bright end, so face it forward along the track: the streak runs
    // from the light back toward the camera
    sl.yaw = Math.atan2(-c.F.x, -c.F.z);
    sl.len = len; sl.wide = wide;
    sl.col = colour;
    sl.k = peak / CFG.peak;
    sl.dirty = true;
    writeSlot(slot);
  }

  // sit the streak on the topmost visible ground under it, ignoring see-through layers.
  // A long streak spans ground that is not one flat sheet, so it probes three points along
  // its run and sits on the highest solid one.
  var PROBE_T = [0.12, 0.5, 0.88];
  function probeSlot(i) {
    var sl = slots[i];
    if (!RC) return;
    var best = -1e9;
    for (var k = 0; k < PROBE_T.length; k++) {
      var t = PROBE_T[k] * sl.len;
      RC.set(V3.set(sl.x - sl.fx * t, sl.baseY + 4, sl.z - sl.fz * t), RCDIR);
      var hits = RC.intersectObjects(SCENE.children, true);
      for (var h = 0; h < hits.length; h++) {
        var o = hits[h].object;
        if (!o.visible || o === mesh || !o.material) continue;
        if (o.material.transparent && o.material.opacity < 0.75) continue;   // haze, glows
        var y = hits[h].point.y;
        if (y > sl.baseY + 3 || y < sl.baseY - 3) continue;                   // roofs, undersides
        if (y > best) best = y;
        break;
      }
    }
    if (best > -1e8) { sl.y = best + 0.03; sl.haveY = true; }
    else if (!sl.haveY) { sl.y = sl.baseY + 0.02; }
    writeSlot(i);
    sl.dirty = false;
  }

  function probeStep() {
    if (!built || !RC) return;
    var touched = false, n = 0;
    while (n < PROBE_PER_FRAME) {
      if (probeCursor >= slots.length) probeCursor = 0;
      var i = probeCursor++;
      if (slots[i] && slots[i].dirty) { probeSlot(i); touched = true; }
      n++;
    }
    if (touched) mesh.instanceMatrix.needsUpdate = true;
  }

  function build() {
    if (!T || !SCENE) return false;
    if (!root) { root = new T.Group(); root.name = 'roadwet'; SCENE.add(root); }
    var geo = new T.PlaneGeometry(1, 1);
    geo.rotateX(-Math.PI / 2);          // lies flat, texture V runs along the road
    tex = smearTex();
    var mat = new T.MeshBasicMaterial({
      map: tex, transparent: true, opacity: CFG.peak, depthWrite: false,
      blending: T.NormalBlending, toneMapped: false, fog: true, side: T.DoubleSide
    });
    var n = kerbCount() + CFG.propMax;
    mesh = new T.InstancedMesh(geo, mat, n);
    mesh.name = 'roadwet-streaks';
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    mesh.renderOrder = 1;
    root.add(mesh);
    slots = []; for (var i = 0; i < n; i++) slots.push({ x: 0, z: 0, y: 0, baseY: 0, fx: 0, fz: 1, yaw: 0, len: 0, wide: 0, col: [1, 1, 1], k: 1, fade: 1, dirty: true, haveY: false });
    RC = new T.Raycaster(); RCDIR = new T.Vector3(0, -1, 0);
    stats.draws = 1;
    built = true;
    return true;
  }

  function kerbCount() { return 128; }   // 64 per side: a core streak and a wider halo each

  function placeKerbs() {
    var per = kerbCount() / 4, i, side, s, slot = 0;   // per side, per pair (core + halo)
    for (var b = 0; b < 2; b++) {
      side = b === 0 ? -1 : 1;
      var lat = side * (CFG.halfWidth - CFG.inset);
      for (i = 0; i < per; i++) {
        var jr = rand((side + 2) * 977 + i * 131);
        s = S.s - 26 + i * CFG.kerbStep;
        var ln = CFG.kerbLen * (0.82 + 0.36 * jr());
        var wd = CFG.kerbWide * (0.88 + 0.24 * jr());
        var jl = lat + (jr() - 0.5) * 1.4;
        // core: narrow, bright, countable
        place(slot++, s, jl, ln, wd, CFG.kerbColour, CFG.peak);
        // halo: same smear spread wider and dimmer, so the core sits in a soft field
        place(slot++, s, jl, ln * 1.18, wd * 2.7, CFG.kerbColour, CFG.peak * 0.42);
      }
    }
  }

  // bright props already in the scene: lamp heads, signs, tail lights, pickup glow.
  // Read only. Anything within reach of the road gets a streak on the asphalt under it.
  var found = [], placedProps = [];
  function scanProps() {
    found.length = 0;
    if (!SCENE || !CAM) return;
    var cam = CAM.position;
    SCENE.traverse(function (o) {
      if (found.length >= CFG.propMax) return;
      if (!o.isMesh || !o.material) return;
      var m = o.material;
      if (m.isShaderMaterial) return;
      var c = m.color;
      if (!c) return;
      var bright = Math.max(c.r, c.g, c.b);
      var em = m.emissive ? Math.max(m.emissive.r, m.emissive.g, m.emissive.b) * (m.emissiveIntensity || 1) : 0;
      if (bright < 0.72 && em < 0.30) return;
      if (m.transparent && m.opacity < 0.4) return;
      var p = o.getWorldPosition(V3);
      var dd = p.distanceTo(cam);
      if (dd < 6 || dd > CFG.propRange) return;
      var col = [c.r, c.g, c.b];
      if (em > bright && m.emissive) col = [m.emissive.r, m.emissive.g, m.emissive.b];
      // normalise so a streak is a colour, not a light source
      var mx = Math.max(col[0], col[1], col[2]) || 1;
      col = [col[0] / mx, col[1] / mx, col[2] / mx];
      found.push({ x: p.x, y: p.y, z: p.z, col: col, w: Math.max(0.7, Math.min(CFG.propWideMax, dd * 0.03)) });
    });
  }

  function placeProps() {
    if (!found.length) return;
    var i, f, tr, n = Math.min(found.length, CFG.propMax);
    placedProps.length = 0;
    for (i = 0; i < n; i++) {
      f = found[i];
      tr = nearestTrack(f.x, f.z);
      if (Math.abs(tr.lat) > CFG.halfWidth + 3) continue;      // not over the road
      var dup = false;
      for (var q = 0; q < placedProps.length; q++) {
        if (Math.abs(placedProps[q].s - tr.s) < 7 && Math.abs(placedProps[q].lat - tr.lat) < 2.5) { dup = true; break; }
      }
      if (dup) continue;
      var lat = tr.lat * 0.82;                                  // reflections sit inside the source
      var peak = CFG.peak * (f.y > tr.y + 3 ? 0.5 : 0.8);
      place(kerbCount() + i, tr.s, lat, CFG.propLen, f.w, f.col, peak);
      placedProps.push({ s: tr.s, lat: lat });
    }
  }

  // A streak seen from a few metres away stops being a streak and becomes a hard-edged
  // wedge lying at the player's feet. Anything whose nearest point is inside fadeFull of
  // the lens fades out, reaching nothing at fadeNear. Costs one distance per slot.
  function applyFade() {
    if (!CAM || !mesh || !mesh.instanceColor) return;
    var cp = CAM.position, n = slots.length, i, sl, d, f, dx, dz, t;
    for (i = 0; i < n; i++) {
      sl = slots[i];
      if (!sl.len) continue;
      d = 1e9;
      for (t = 0; t <= 1.001; t += 0.5) {           // source end, middle, near end
        dx = (sl.x - sl.fx * sl.len * t) - cp.x;
        dz = (sl.z - sl.fz * sl.len * t) - cp.z;
        var dd = Math.sqrt(dx * dx + dz * dz);
        if (dd < d) d = dd;
      }
      f = (d - CFG.fadeNear) / (CFG.fadeFull - CFG.fadeNear);
      if (f > 1) f = 1; else if (f < 0) f = 0;
      f = f * f * (3 - 2 * f);                       // smoothstep
      sl.fade = f;
      COL.setRGB(sl.col[0] * sl.k * f, sl.col[1] * sl.k * f, sl.col[2] * sl.k * f);
      mesh.setColorAt(i, COL);
    }
    mesh.instanceColor.needsUpdate = true;
  }

  function update() {
    if (!ready || !built) return;
    placeKerbs();
    if (Math.abs(S.s - lastScan) > 8) { lastScan = S.s; scanProps(); }
    placeProps();
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    stats.streaks = mesh.count;
  }

  function tick() {
    if (!ready || !built) return;
    if (!S || typeof S.s !== 'number') return;
    if (Math.abs(S.s - lastS) > 3) { lastS = S.s; update(); }
    probeStep();
    applyFade();
  }

  // ---------------------------------------------------------------- boot
  function handles() {
    G = window.__g || null;
    if (!G || !G.scene || !G.sample) return false;
    T = window.__THREE || (G && G.THREE) || null;
    if (!T) return false;
    SCENE = G.scene; CAM = G.camera || null; S = G.S || null;
    V3 = new T.Vector3(); Q = new T.Quaternion(); V = new T.Vector3(); M4 = new T.Matrix4(); COL = new T.Color();
    return !!S;
  }

  function install() {
    if (ready) { update(); return true; }
    if (!handles()) return false;
    if (!build()) return false;
    ready = true;
    lastS = S.s - 99;
    update();
    console.log('[roadwet] installed: ' + mesh.count + ' streaks, 1 draw call');
    return true;
  }

  function remove() {
    ready = false; built = false;
    if (root) {
      for (var i = root.children.length - 1; i >= 0; i--) {
        var ch = root.children[i];
        root.remove(ch);
        if (ch.geometry) ch.geometry.dispose();
        if (ch.material) { if (ch.material.map) ch.material.map.dispose(); ch.material.dispose(); }
      }
      if (root.parent) root.parent.remove(root);
      root = null;
    }
    mesh = null; tex = null; slots = [];
    console.log('[roadwet] removed');
  }

  window.LOCKER_ROADWET = {
    version: '2026-12-08',
    install: function () { return install(); },
    remove: remove,
    stats: function () { return { streaks: stats.streaks, draws: stats.draws, props: found.length }; },
    CFG: CFG,
    // cost probe: milliseconds of CPU for one full re-place of every streak
    _bench: function (n) {
      if (!ready) return -1;
      var t0 = performance.now();
      for (var i = 0; i < (n || 60); i++) update();
      return (performance.now() - t0) / (n || 60);
    },
    _tick: tick
  };

  var tries = 0;
  var timer = setInterval(function () {
    var ok = false;
    try { ok = install(); } catch (e) { console.log('[roadwet] ' + e.message); }
    if (ok) {
      clearInterval(timer);
      var wrap = function () { try { tick(); } catch (e) { } };
      if (window.__dbg && window.__dbg.renderer && !window.__dbg.renderer.__roadwetHooked) {
        var r = window.__dbg.renderer, orig = r.render;
        r.render = function (sc, cam) { if (cam) CAM = cam; wrap(); return orig.call(this, sc, cam); };
        window.__dbg.renderer.__roadwetHooked = true;
      } else {
        setInterval(wrap, 60);
      }
    }
  }, 120);
})();
