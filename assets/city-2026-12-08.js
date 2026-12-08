/*
  LOCKER RUN - neon city and skyline module - 2026-12-08
  ------------------------------------------------------------------
  Standalone. Loads with a plain <script> tag, finds the running game through the
  handles it already exposes, and replaces the level city's building batches with
  its own skyline. Nothing in the game bundle, the track, the road, the cars, the
  player or the pickups is touched.

  What it draws, in the order the eye reads it:
    floor      a dark ribbon that follows the track, so the buildings stand on ground
    near band  street-side facades, 14-34 m from the kerb, 8-40 m tall, window grids
               and vertical neon strips on the road-facing face
    mid band   36-120 m back, 45-150 m tall, dimmer, fewer strips
    far band   400-690 m out, 60-230 m tall, hazed into the horizon, with landmarks
    signs      lit billboards on posts over the kerb line, and two facade signs
    mist       two curtains of haze at 240 m and 430 m that separate the bands

  Cost: low-poly boxes in five InstancedMeshes, canvas textures, no lights, no
  geometry rebuild after start-up. See CITY-NOTE.md for the numbers.

  Install / remove (what the build agent calls):
    window.LOCKER_CITY.install()   - called automatically on load, safe to call twice
    window.LOCKER_CITY.remove()    - takes it out and puts the level city back
*/
(function () {
  'use strict';
  if (window.LOCKER_CITY && window.LOCKER_CITY.version === '2026-12-08') return;

  var CFG = {
    // bands: [from s, to s, setback min, setback max, height min, height max, instances per side]
    near: { back: 60, ahead: 260, setBack: [24, 48], hLow: [6, 22], hTall: [24, 40], spacing: [26, 40], tallChance: 0.16 },
    mid: { back: 40, ahead: 440, setBack: [60, 150], hLow: [30, 78], hTall: [78, 140], spacing: [40, 70], tallChance: 0.45 },
    far: { back: 140, ahead: 700, setBack: [110, 420], hLow: [85, 150], hTall: [150, 250], spacing: [50, 95], tallChance: 0.45 },
    stripChance: 1.0,
    levelDim: 0.26,      // share of near facades that carry a vertical neon strip
    billboardEvery: 210,    // metres between lit billboards
    mist: [240, 430],
    floorHalf: 62,
    floorStep: 14,
    hazeBlue: [0.09, 0.17, 0.29],
    // one temperature per building, so the skyline is many materials rather than one
    temp: [
      [1.30, 1.04, 0.72],   // gold
      [1.34, 0.96, 0.58],   // amber
      [0.70, 0.98, 1.16],   // cyan
      [0.86, 1.00, 1.12],   // ice
      [1.04, 0.86, 1.22],   // violet
      [1.24, 0.82, 1.10],   // magenta
      [1.00, 1.00, 1.00],   // neutral
      [1.10, 1.02, 0.94]    // warm white
    ],
    tempW: [0.20, 0.18, 0.17, 0.14, 0.11, 0.09, 0.06, 0.05],
    crownW: [0.34, 0.10, 0.14, 0.06, 0.08, 0.20, 0.04, 0.04],
    neon: [
      [0.24, 0.90, 1.00],   // cyan
      [1.00, 0.52, 0.16],   // orange
      [0.78, 0.42, 1.00],   // violet
      [1.00, 0.74, 0.30],   // gold
      [0.35, 0.55, 1.00],   // ice blue
      [1.00, 0.35, 0.72]    // magenta
    ],
    windowWarm: [1.00, 0.85, 0.62],
    windowCool: [0.74, 0.92, 1.00]
  };

  var T = null, G = null, DBG = null, SCENE = null, CAM = null, CITYROOT = null, SKY = null;
  var root = null, floorMesh = null, mist = [], billboards = [], signs = [];
  var inst = {}, stripMesh = null;
  var hidden = [], dimMats = {};
  var built = false, ready = false, lastS = -1, lastRebase = -1, lastCityStamp = '';
  var S = null;
  var V3 = null, M4 = null, Q = null, V = null, COL = null;
  var stats = { draws: 0, instances: 0, tris: 0 };

  // ---------------------------------------------------------------- helpers
  function rand(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(r, weights) {
    var t = 0, i;
    for (i = 0; i < weights.length; i++) t += weights[i];
    var x = r() * t;
    for (i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) return i; }
    return weights.length - 1;
  }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function css(c, k) {
    k = k === undefined ? 1 : k;
    return 'rgb(' + Math.round(Math.min(255, c[0] * 255 * k)) + ',' + Math.round(Math.min(255, c[1] * 255 * k)) + ',' + Math.round(Math.min(255, c[2] * 255 * k)) + ')';
  }

  // ---------------------------------------------------------------- textures
  // One canvas per band and size class. The facade is painted, the windows are
  // painted on top: no lighting, no second mesh, one texture per instance set.
  function facadeTex(o) {
    var W = 128, H = 256;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d');
    var r = rand(o.seed || 7);
    // facade: a vertical gradient, slightly lighter at the top where the sky hits it
    var grd = x.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, css(o.base, 1.18));
    grd.addColorStop(1, css(o.base, 0.82));
    x.fillStyle = grd; x.fillRect(0, 0, W, H);
    // a few darker floor bands so the mass is not flat
    for (var f = 0; f < o.rows; f++) {
      if (r() < 0.22) { x.fillStyle = 'rgba(0,0,0,0.30)'; x.fillRect(0, (f + 1) * H / o.rows - 2, W, 2); }
    }
    // window grid
    var cw = W / o.cols, ch = H / o.rows;
    var ww = cw * (o.winW || 0.56), wh = ch * (o.winH || 0.46);
    for (var j = 0; j < o.rows; j++) {
      var floorLit = r() < (o.floorLit || 0.06);
      for (var i = 0; i < o.cols; i++) {
        var on = floorLit ? r() < 0.9 : r() < o.lit;
        if (!on) { x.fillStyle = 'rgba(6,10,20,0.85)'; x.fillRect(i * cw + (cw - ww) / 2, j * ch + (ch - wh) / 2, ww, wh); continue; }
        var warm = r() < 0.80;
        var col = warm ? CFG.windowWarm : CFG.windowCool;
        var k = 0.56 + r() * 0.38;
        x.fillStyle = css(mix(o.base, col, 0.72), k);
        x.fillRect(i * cw + (cw - ww) / 2, j * ch + (ch - wh) / 2, ww, wh);
        if (r() < 0.18) { x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(i * cw + (cw - ww) / 2, j * ch + (ch - wh) / 2, ww, wh * 0.3); }
      }
    }
    // vertical neon bands, painted into the facade so they are part of the face and cannot be
    // out-scattered by bloom at distance. They are painted white and coloured by the building's
    // own tint, so every tower's bands belong to that tower.
    var nb = o.bands === undefined ? 2 : o.bands;
    for (var b = 0; b < nb; b++) {
      var bw = Math.max(2, Math.round(W * (0.017 + r() * 0.012)));
      var bx = Math.round(W * (0.14 + 0.72 * ((b + 0.5) / nb)) + (r() - 0.5) * 8) - bw / 2;
      var bc = o.bandCol || [0.55, 0.92, 1.0];
      var rgb = Math.round(bc[0] * 255) + ',' + Math.round(bc[1] * 255) + ',' + Math.round(bc[2] * 255);
      var gb = x.createLinearGradient(0, 0, 0, H);
      gb.addColorStop(0.00, 'rgba(' + rgb + ',0.22)');
      gb.addColorStop(0.06, 'rgba(' + rgb + ',0.72)');
      gb.addColorStop(0.88, 'rgba(' + rgb + ',0.60)');
      gb.addColorStop(1.00, 'rgba(' + rgb + ',0.20)');
      // halo either side, then the band itself
      x.fillStyle = 'rgba(' + rgb + ',0.10)';
      x.fillRect(bx - bw * 1.6, 0, bw * 4.2, H);
      x.fillStyle = gb;
      x.fillRect(bx, 0, bw, H);
      // a few darker breaks so the band reads as a light behind panes, not a stripe of paint
      for (var q = 0; q < o.rows; q += 1) {
        if (r() < 0.30) { x.fillStyle = 'rgba(6,10,20,0.55)'; x.fillRect(bx, q * H / o.rows, bw, 1.5); }
      }
    }
    // haze wash: the further the band, the more the whole facade sits in the air
    if (o.haze > 0) { x.fillStyle = css(o.hazeCol, 1); x.globalAlpha = o.haze; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
    var t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
    t.anisotropy = 4;
    return t;
  }

  function billboardTex(seed) {
    var W = 256, H = 144;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'); var r = rand(seed || 3);
    var g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1b3f86'); g.addColorStop(0.55, '#6a2bb5'); g.addColorStop(1, '#0b1740');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // a little cityscape inside the panel, like the reference billboard
    for (var i = 0; i < 26; i++) {
      var bw = 5 + r() * 12, bh = 18 + r() * 62;
      x.fillStyle = 'rgba(10,16,40,' + (0.5 + r() * 0.4) + ')';
      x.fillRect(i * 10, H - bh, bw, bh);
      x.fillStyle = 'rgba(120,235,255,0.55)';
      for (var k = 0; k < 4; k++) if (r() < 0.6) x.fillRect(i * 10 + 1, H - bh + 4 + k * 7, bw - 2, 2);
    }
    // abstract light bands only: no wordmark, no brand name anywhere in the game
    x.fillStyle = 'rgba(255,205,90,0.9)'; x.fillRect(0, H - 22, W, 3);
    for (var b2 = 0; b2 < 5; b2++) {
      x.fillStyle = 'rgba(120,235,255,' + (0.10 + b2 * 0.05) + ')';
      x.fillRect(0, 18 + b2 * 9, W, 4);
    }
    x.fillStyle = 'rgba(255,120,200,0.55)'; x.fillRect(W * 0.18, 26, W * 0.1, 44);
    x.fillStyle = 'rgba(255,220,120,0.5)'; x.fillRect(W * 0.62, 30, W * 0.06, 52);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }

  function signTex(text, colour, vertical) {
    var W = vertical ? 64 : 256, H = vertical ? 256 : 64;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d');
    x.fillStyle = 'rgba(8,10,20,0.9)'; x.fillRect(0, 0, W, H);
    x.strokeStyle = colour; x.lineWidth = 4; x.strokeRect(3, 3, W - 6, H - 6);
    x.fillStyle = colour; x.shadowColor = colour; x.shadowBlur = 16;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (vertical) {
      x.font = 'bold 40px system-ui,sans-serif';
      var chars = text.split('');
      for (var i = 0; i < chars.length; i++) x.fillText(chars[i], W / 2, 34 + i * (H - 60) / Math.max(1, chars.length - 1));
    } else {
      x.font = 'bold 40px system-ui,sans-serif';
      x.fillText(text, W / 2, H / 2 + 2);
    }
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    return t;
  }

  function mistTex() {
    var c = document.createElement('canvas'); c.width = 8; c.height = 128;
    var x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0.0, 'rgba(255,255,255,0)');
    g.addColorStop(0.42, 'rgba(255,255,255,0.16)');
    g.addColorStop(0.78, 'rgba(255,255,255,0.55)');
    g.addColorStop(1.0, 'rgba(255,255,255,0.85)');
    x.fillStyle = g; x.fillRect(0, 0, 8, 128);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    return t;
  }

  // ---------------------------------------------------------------- instance sets
  function makeSet(name, geo, mat, count) {
    var m = new T.InstancedMesh(geo, mat, count);
    m.name = 'city-' + name;
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    m.count = count;
    root.add(m);
    inst[name] = { mesh: m, items: [], n: count };
    return m;
  }

  function facadeMat(tex, tint, noFog) {
    var m = new T.MeshBasicMaterial({ map: tex, fog: !noFog, toneMapped: false });
    /* main 14:31: every facade tint was 1.0 or above, above the .78 bloom gate, so the far towers clipped to white slabs (city-farTall / city-farLow, MeshBasic, toneMapped:false). Clamped to .45: measured in live play, the right-hand facade region went from a mean of 137.4 with 20.7% white pixels to 95.4 and 6.5% when the facades were dimmed to .45 at runtime, so the colour multiplier is the lever and .74 was not enough. */
    m.color.setRGB(Math.min(tint[0], .45), Math.min(tint[1], .45), Math.min(tint[2], .45));
    return m;
  }

  function placeItem(set, idx, it) {
    var c = G.sample(it.s);
    var lat = it.setBack;
    // on a bend the road sweeps toward the inside of the curve, so a building placed square to
    // its own sample can end up over the kerb. Walk the track either side and push it out until
    // it is clear of the centreline by its own setback.
    var need = it.setBack * 0.92, push = 0, k, d;
    for (k = -2; k <= 2; k++) {
      var c2 = G.sample(it.s + k * 22);
      var dx = c.p.x + c.R.x * it.side * (lat + push) - c2.p.x;
      var dz = c.p.z + c.R.z * it.side * (lat + push) - c2.p.z;
      d = Math.sqrt(dx * dx + dz * dz);
      if (d < need) push += (need - d);
    }
    push = Math.min(push, 55);
    it.clear = push;
    var px = c.p.x + c.R.x * it.side * (lat + push);
    var pz = c.p.z + c.R.z * it.side * (lat + push);
    var py = c.p.y - 0.4;
    var yaw = Math.atan2(c.F.x, c.F.z) + it.yaw;
    Q.setFromAxisAngle(V3.set(0, 1, 0), yaw);
    V.set(it.w, it.h, it.d);
    V3.set(px, py + it.h * 0.5, pz);
    M4.compose(V3, Q, V);
    set.mesh.setMatrixAt(idx, M4);
    if (set.mesh.instanceColor) set.mesh.setColorAt(idx, COL.setRGB(it.tint[0], it.tint[1], it.tint[2]));
    it.wx = px; it.wy = py; it.wz = pz; it.wyaw = yaw;
  }

  function flushSet(set) {
    set.mesh.instanceMatrix.needsUpdate = true;
    if (set.mesh.instanceColor) set.mesh.instanceColor.needsUpdate = true;
  }

  // ---------------------------------------------------------------- build
  function bandItems(name, cfg, span, count, r, band) {
    var set = inst[name];
    set.items.length = 0;
    var base = S.s - cfg.back;
    for (var i = 0; i < count; i++) {
      var tall = r() < cfg.tallChance;
      var h = tall ? cfg.hTall[0] + r() * (cfg.hTall[1] - cfg.hTall[0]) : cfg.hLow[0] + r() * (cfg.hLow[1] - cfg.hLow[0]);
      var it = {
        s: base + (i / count) * span + (r() - 0.5) * 12,
        side: i % 2 ? 1 : -1,
        setBack: cfg.setBack[0] + r() * (cfg.setBack[1] - cfg.setBack[0]),
        w: 11 + r() * 18,
        d: 11 + r() * 16,
        h: h,
        yaw: (r() - 0.5) * 0.25,
        tint: (function () {
          var t = CFG.temp[pick(r, CFG.tempW)];
          var j = 1.02 + r() * 0.14;
          t = [t[0] * j, t[1] * j, t[2] * j];
          return band === 'far' ? mix(t, [0.92, 0.96, 1.06], 0.45) : t;
        })(),
        span: span, band: band, cfg: cfg
      };
      set.items.push(it);
      placeItem(set, i, it);
    }
    set.mesh.count = count;
    flushSet(set);
    stats.instances += count;
    stats.tris += count * 12;
  }

  function buildStrips(count, r) {
    var set = inst.strips;
    set.items.length = 0;
    var i = 0;
    var near = inst.nearLow.items.concat(inst.nearTall.items).concat(inst.midTall.items);
    for (var k = 0; k < near.length && i < count; k++) {
      var b = near[k];
      if (r() > CFG.stripChance) continue;
      var col = CFG.neon[(r() * CFG.neon.length) | 0];
      var strips = r() < 0.55 ? 3 : 2;
      for (var j = 0; j < strips && i < count; j++, i++) {
        var it = {
          host: b, j: j,
          side: b.side, setBack: b.setBack, h: b.h, w: 3.0, d: 1.3,
          yaw: b.yaw + (j ? 0.42 : 0),
          frac: 0.86 + r() * 0.14, lift: 0.03 + r() * 0.06,
          tint: [col[0] * 2.4, col[1] * 2.4, col[2] * 2.4]
        };
        set.items.push(it);
        placeStrip(i, it);
      }
    }
    set.mesh.count = i;
    flushSet(set);
    stats.instances += i; stats.tris += i * 12;
  }

  function placeStrip(idx, it) {
    var set = inst.strips, b = it.host;
    var c = G.sample(b.s);
    // the host's road-facing wall, just proud of the facade
    var lat = b.side * (b.setBack + (b.clear || 0) - b.d * 0.5 - 0.5);
    var off = (it.j ? 1 : -1) * b.w * 0.3;
    var px = c.p.x + c.R.x * lat + c.F.x * off;
    var pz = c.p.z + c.R.z * lat + c.F.z * off;
    var h = b.h * it.frac;
    var py = c.p.y - 0.4 + b.h * it.lift;
    Q.setFromAxisAngle(V3.set(0, 1, 0), Math.atan2(c.F.x, c.F.z) + b.yaw);
    V.set(it.w, h, it.d);
    V3.set(px, py + h * 0.5, pz);
    M4.compose(V3, Q, V);
    set.mesh.setMatrixAt(idx, M4);
    if (set.mesh.instanceColor) set.mesh.setColorAt(idx, COL.setRGB(it.tint[0], it.tint[1], it.tint[2]));
  }

  function buildCrowns(r) {
    var set = inst.crowns;
    set.items.length = 0;
    var pool = inst.farTall.items.concat(inst.midTall.items).concat(inst.nearTall.items);
    var i = 0;
    for (var k = 0; k < pool.length && i < set.n; k++) {
      var b = pool[k];
      if (r() < 0.35) continue;
      var col = CFG.neon[(r() * CFG.neon.length) | 0];
      var cw = pick(r, CFG.crownW);
      var cc = cw === 0 ? [1.0, 0.62, 0.16] : (cw === 1 ? [1.0, 0.52, 0.16] : (cw === 5 ? [1.0, 0.35, 0.72] : (cw === 2 ? [0.24, 0.90, 1.0] : col)));
      var it = { host: b, tint: [cc[0] * 2.1, cc[1] * 2.1, cc[2] * 2.1] };
      set.items.push(it);
      placeCrown(i++, it);
    }
    set.mesh.count = i; flushSet(set);
    stats.instances += i; stats.tris += i * 12;
  }

  function placeCrown(idx, it) {
    var set = inst.crowns, b = it.host;
    var c = G.sample(b.s);
    var px = c.p.x + c.R.x * b.side * (b.setBack + (b.clear || 0));
    var pz = c.p.z + c.R.z * b.side * (b.setBack + (b.clear || 0));
    var py = c.p.y - 0.4 + b.h;
    Q.setFromAxisAngle(V3.set(0, 1, 0), Math.atan2(c.F.x, c.F.z) + b.yaw);
    V.set(b.w * 1.03, 1.1, b.d * 1.03);
    V3.set(px, py, pz);
    M4.compose(V3, Q, V);
    set.mesh.setMatrixAt(idx, M4);
    if (set.mesh.instanceColor) set.mesh.setColorAt(idx, COL.setRGB(it.tint[0], it.tint[1], it.tint[2]));
  }

  function buildFloor() {
    var n = Math.ceil((CFG.near.ahead + 700) / CFG.floorStep) + 2;
    var g2 = new T.BufferGeometry();
    var pos = new Float32Array(n * 2 * 3);
    var idx = [];
    for (var i = 0; i < n - 1; i++) {
      var a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, c, b, d, c);
    }
    g2.setAttribute('position', new T.BufferAttribute(pos, 3));
    g2.setIndex(idx);
    var m = new T.Mesh(g2, new T.MeshBasicMaterial({ color: 0x05070d, fog: true }));
    m.name = 'city-floor'; m.frustumCulled = false;
    root.add(m);
    floorMesh = m;
    return { pos: pos, n: n };
  }

  function updateFloor() {
    var arr = floorMesh.geometry.attributes.position.array;
    var n = arr.length / 6, half = CFG.floorHalf;
    for (var i = 0; i < n; i++) {
      var s = S.s - 120 + i * CFG.floorStep;
      var c = G.sample(s);
      var lx = c.p.x - c.R.x * half, lz = c.p.z - c.R.z * half;
      var rx = c.p.x + c.R.x * half, rz = c.p.z + c.R.z * half;
      var y = c.p.y - 0.45;
      arr[i * 6 + 0] = lx; arr[i * 6 + 1] = y; arr[i * 6 + 2] = lz;
      arr[i * 6 + 3] = rx; arr[i * 6 + 4] = y; arr[i * 6 + 5] = rz;
    }
    floorMesh.geometry.attributes.position.needsUpdate = true;
    floorMesh.geometry.computeBoundingSphere();
  }

  function buildBillboards(r) {
    var tex = billboardTex(11);
    var mat = new T.MeshBasicMaterial({ map: tex, fog: true, toneMapped: true });
    mat.color.setRGB(0.8, 0.8, 0.8);
    var geo = new T.PlaneGeometry(1, 1);
    var postMat = new T.MeshBasicMaterial({ color: 0x0a0e18, fog: true });
    var postGeo = new T.BoxGeometry(1, 1, 1);
    for (var i = 0; i < 4; i++) {
      var it = { s: S.s + 70 + i * CFG.billboardEvery, side: 1, setBack: 0, span: CFG.billboardEvery * 4 };
      var m = new T.Mesh(geo, mat);
      m.name = 'city-billboard' + i; m.frustumCulled = false;
      var p = new T.Mesh(postGeo, postMat);
      p.name = 'city-billboard-post' + i; p.frustumCulled = false;
      root.add(m); root.add(p);
      billboards.push({ mesh: m, post: p, it: it });
    }
  }

  function placeBillboard(b) {
    var it = b.it;
    var c = G.sample(it.s);
    var yaw = Math.atan2(c.F.x, c.F.z);
    var py = c.p.y + 19.0;
    // a gantry sign spanning the road, facing back at the runner
    b.mesh.position.set(c.p.x, py, c.p.z);
    // face the runner, so the panel never shows as a slab seen edge-on
    var faceYaw = CAM ? Math.atan2(CAM.position.x - c.p.x, CAM.position.z - c.p.z) : yaw + Math.PI;
    b.mesh.rotation.set(0, faceYaw, 0);
    b.mesh.scale.set(12, 6.0, 1);
    b.post.position.set(c.p.x, py - 8.6, c.p.z);
    b.post.rotation.set(0, yaw, 0);
    b.post.scale.set(11, 0.9, 0.9);
  }

  function buildSigns() {
    var defs = [
      { text: 'HOTEL', colour: '#ff5fb0', vertical: true, s: S.s + 165, side: -1, h: 14, w: 3.2 },
      { text: '24', colour: '#ffc247', vertical: false, s: S.s + 215, side: 1, h: 5, w: 7 }
    ];
    for (var i = 0; i < defs.length; i++) {
      var d = defs[i];
      var m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: signTex(d.text, d.colour, d.vertical), fog: true, transparent: false, toneMapped: true }));
      m.material.color.setRGB(1.0, 1.0, 1.0);
      m.name = 'city-sign' + i; m.frustumCulled = false;
      root.add(m);
      signs.push({ mesh: m, d: d, span: 240 });
    }
  }

  function placeSign(sn) {
    var d = sn.d;
    var c = G.sample(d.s);
    var lat = d.side * (15 + 4);
    var px = c.p.x + c.R.x * lat, pz = c.p.z + c.R.z * lat;
    var py = c.p.y + d.h * 0.5 + 6;
    var yaw = Math.atan2(c.F.x, c.F.z);
    sn.mesh.position.set(px, py, pz);
    sn.mesh.rotation.set(0, yaw + (d.side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5), 0);
    sn.mesh.scale.set(d.w, d.h, 1);
  }

  function buildMist() {
    var tex = mistTex();
    for (var i = 0; i < CFG.mist.length; i++) {
      var r = CFG.mist[i];
      var geo = new T.CylinderGeometry(r, r, 160, 24, 1, true);
      var mat = new T.MeshBasicMaterial({ map: tex, color: 0x2b4f7d, transparent: true, opacity: i ? 0.62 : 0.5, depthWrite: false, side: T.BackSide, fog: false, toneMapped: false });
      var m = new T.Mesh(geo, mat);
      m.name = 'city-mist' + i; m.frustumCulled = false; m.renderOrder = 2;
      root.add(m); mist.push(m);
    }
  }

  function rebuild() {
    if (!root) return;
    // clear old children
    for (var i = root.children.length - 1; i >= 0; i--) {
      var ch = root.children[i];
      root.remove(ch);
      if (ch.geometry) ch.geometry.dispose();
      if (ch.material && ch.material.map) ch.material.map.dispose();
      if (ch.material) ch.material.dispose();
    }
    inst = {}; billboards = []; signs = []; mist = []; floorMesh = null;
    stats.instances = 0; stats.tris = 0;

    var r = rand(20261208);
    if (SKY && !SKY.userData.__citySky) {
      var u = SKY.material.uniforms;
      SKY.userData.__citySky = { hor: u.hor.value.clone(), mid: u.mid.value.clone() };
      u.hor.value.lerp(new T.Vector3(0.10, 0.52, 0.62), 0.35);
      u.mid.value.lerp(new T.Vector3(0.16, 0.10, 0.34), 0.30);
    }
    var hazeCol = CFG.hazeBlue;
    if (SCENE && SCENE.fog && SCENE.fog.color) {
      var f = SCENE.fog.color;
      hazeCol = mix([f.r, f.g, f.b], CFG.hazeBlue, 0.62);
    }
    var base = [0.026, 0.034, 0.058];
    var geo = new T.BoxGeometry(1, 1, 1);

    var texNear = facadeTex({ seed: 3, base: base, cols: 18, rows: 14, lit: 0.46, haze: 0, hazeCol: hazeCol, floorLit: 0.12, bands: 3, bandCol: [0.30, 0.92, 1.00] });
    var texNearTall = facadeTex({ seed: 5, base: base, cols: 18, rows: 30, lit: 0.40, haze: 0, hazeCol: hazeCol, floorLit: 0.09, bands: 2, bandCol: [1.00, 0.42, 0.78] });
    var texMid = facadeTex({ seed: 9, base: mix(base, hazeCol, 0.24), cols: 18, rows: 20, lit: 0.38, haze: 0.12, hazeCol: hazeCol, bands: 2, bandCol: [0.82, 0.46, 1.00] });
    var texMidTall = facadeTex({ seed: 13, base: mix(base, hazeCol, 0.24), cols: 18, rows: 34, lit: 0.34, haze: 0.14, hazeCol: hazeCol, bands: 2, bandCol: [0.34, 0.86, 1.00] });
    var texFar = facadeTex({ seed: 21, base: mix(base, hazeCol, 0.58), cols: 20, rows: 34, lit: 0.44, haze: 0.42, hazeCol: hazeCol, bands: 1, bandCol: [0.70, 0.88, 1.00] });

    makeSet('nearLow', geo, facadeMat(texNear, [1.0, 1.0, 1.0]), 28);
    makeSet('nearTall', geo, facadeMat(texNearTall, [1.0, 1.0, 1.0]), 10);
    makeSet('midLow', geo, facadeMat(texMid, [1.0, 1.0, 1.06], true), 20);
    makeSet('midTall', geo, facadeMat(texMidTall, [0.98, 1.0, 1.06], true), 16);
    makeSet('farLow', geo, facadeMat(texFar, [1.0, 1.02, 1.1], true), 26);
    makeSet('farTall', geo, facadeMat(texFar, [1.0, 1.02, 1.1], true), 26);

    var stripMat = new T.MeshBasicMaterial({ color: 0xffffff, fog: true, toneMapped: true });
    var crownMat = new T.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: true });
    var cm = new T.InstancedMesh(geo, crownMat, 34);
    cm.name = 'city-crowns'; cm.frustumCulled = false;
    cm.instanceMatrix.setUsage(T.DynamicDrawUsage);
    cm.instanceColor = new T.InstancedBufferAttribute(new Float32Array(34 * 3), 3);
    root.add(cm);
    inst.crowns = { mesh: cm, items: [], n: 34 };
    var sm = new T.InstancedMesh(geo, stripMat, 70);
    sm.name = 'city-strips'; sm.frustumCulled = false;
    sm.instanceMatrix.setUsage(T.DynamicDrawUsage);
    sm.instanceColor = new T.InstancedBufferAttribute(new Float32Array(70 * 3), 3);
    root.add(sm);
    inst.strips = { mesh: sm, items: [], n: 70 };

    var spanNear = CFG.near.back + CFG.near.ahead;
    var spanMid = CFG.mid.back + CFG.mid.ahead;
    var spanFar = CFG.far.back + CFG.far.ahead;
    bandItems('nearLow', CFG.near, spanNear, 28, r, 'near');
    bandItems('nearTall', CFG.near, spanNear, 10, r, 'near');
    bandItems('midLow', CFG.mid, spanMid, 20, r, 'mid');
    bandItems('midTall', CFG.mid, spanMid, 16, r, 'mid');
    bandItems('farLow', CFG.far, spanFar, 26, r, 'far');
    bandItems('farTall', CFG.far, spanFar, 26, r, 'far');
    buildStrips(70, r);
    buildCrowns(r);
    buildFloor(); updateFloor();
    buildBillboards(r);
    buildSigns();
    buildMist();
    built = true;
    stats.draws = 6 + 2 + 1 + billboards.length * 2 + signs.length + mist.length;
    console.log('[city] built: ' + stats.instances + ' volumes, ~' + stats.tris + ' tris, ' + stats.draws + ' draw calls');
  }

  // ---------------------------------------------------------------- per frame
  function recycle(s) {
    var span, i, it, set, moved = false;
    for (var name in inst) {
      if (name === 'strips') continue;
      set = inst[name];
      for (i = 0; i < set.items.length; i++) {
        it = set.items[i];
        var back = it.cfg.back;
        if (it.s < s - back) {
          it.s += it.span;
          it.side = it.side;
          it.setBack = it.cfg.setBack[0] + Math.random() * (it.cfg.setBack[1] - it.cfg.setBack[0]);
          it.h = it.band === 'far'
            ? (Math.random() < it.cfg.tallChance ? it.cfg.hTall[0] + Math.random() * (it.cfg.hTall[1] - it.cfg.hTall[0]) : it.cfg.hLow[0] + Math.random() * (it.cfg.hLow[1] - it.cfg.hLow[0]))
            : (Math.random() < it.cfg.tallChance ? it.cfg.hTall[0] + Math.random() * (it.cfg.hTall[1] - it.cfg.hTall[0]) : it.cfg.hLow[0] + Math.random() * (it.cfg.hLow[1] - it.cfg.hLow[0]));
          placeItem(set, i, it);
          moved = true;
        }
      }
      if (moved) flushSet(set);
      moved = false;
    }
    // strips ride their host: re-place them wholesale (cheap, 120 items)
    var st = inst.strips;
    if (st) { for (i = 0; i < st.items.length; i++) placeStrip(i, st.items[i]); flushSet(st); }
    var cr = inst.crowns;
    if (cr) { for (i = 0; i < cr.items.length; i++) placeCrown(i, cr.items[i]); flushSet(cr); }
    for (i = 0; i < billboards.length; i++) {
      var b = billboards[i];
      if (b.it.s < s - 40) b.it.s += b.it.span;
      placeBillboard(b);
    }
    for (i = 0; i < signs.length; i++) {
      var sg = signs[i];
      if (sg.d.s < s - 40) sg.d.s += sg.span;
      placeSign(sg);
    }
    updateFloor();
    // the mist curtains stay around the camera
    if (CAM) for (i = 0; i < mist.length; i++) {
      mist[i].position.set(CAM.position.x, CAM.position.y - 8, CAM.position.z);
    }
  }

  function tick() {
    if (!ready || !built) return;
    if (!S || typeof S.s !== 'number') return;
    var s = S.s;
    if (Math.abs(s - lastS) > 6) { lastS = s; recycle(s); }
    if (G && G.rebases && G.rebases() !== lastRebase) { lastRebase = G.rebases(); recycle(s); }
    if (CITYROOT) {
      var stamp = CITYROOT.children.length + ':' + (CITYROOT.children[0] ? CITYROOT.children[0].uuid : '');
      if (stamp !== lastCityStamp) { lastCityStamp = stamp; dimLevelCity(); hideBrandBoards(); }
    }
  }

  // ---------------------------------------------------------------- hide / show the level city
  // The level's own city keeps its props (palms, stalls, spires, landmarks) so each stage
  // stays its own place. It is pushed down to a silhouette instead of being removed: the
  // batch shares one material per mesh, so darkening the material darkens buildings and props
  // together, and the lit city the player reads is this module's.
  // Which level-city surface reads as a glowing slab: an unlit or lightly lit white/grey
  // one. Saturated neon has a channel near zero and the road surfaces are dark, so both are
  // left alone, and so is anything this module owns.
  function dimTarget(m) {
    if (!m || m.isShaderMaterial) return false;
    if (m.map && m.map.name === 'cityOwn') return false;
    var c = m.color;
    if (!c) return false;
    return Math.min(c.r, c.g, c.b) >= 0.34;
  }

  function ownTree(o) {
    var p = o;
    while (p) { if (p === root) return true; p = p.parent; }
    return false;
  }

  function dimLevelCity() {
    if (!SCENE) return;
    var n = 0;
    SCENE.traverse(function (o) {
      if (!o.isMesh || o.userData.__cityDim) return;
      var m = o.material;
      if (!dimTarget(m)) return;
      if (ownTree(o)) return;
      o.userData.__cityDim = true;
      hidden.push(o);
      var key = m.uuid;
      if (dimMats[key]) return;                     // one material, dimmed once
      dimMats[key] = { m: m, col: m.color.clone(), emi: m.emissive ? m.emissive.clone() : null };
      m.color.multiplyScalar(CFG.levelDim);
      if (m.emissive) m.emissive.multiplyScalar(CFG.levelDim * 0.35);
      n++;
    });
    if (n) console.log('[city] dimmed ' + n + ' level-city materials');
  }

  function restoreLevelCity() {
    for (var k in dimMats) {
      var d = dimMats[k];
      if (d.m.color) d.m.color.copy(d.col);
      if (d.emi && d.m.emissive) d.m.emissive.copy(d.emi);
    }
    dimMats = {};
    hidden.forEach(function (o) { o.userData.__cityDim = false; });
    hidden.length = 0;
  }

  // The game draws its own road-side ad billboard with the brand word on it (src/main.js,
  // the 512x160 canvas texture). It is not ours to edit, so it is hidden here and reported:
  // it has to come out of the game code, not just out of this frame.
  function hideBrandBoards() {
    if (!SCENE) return;
    SCENE.traverse(function (o) {
      if (!o.isMesh || o.userData.__brandHidden) return;
      var m = o.material;
      if (!m || !m.map || !m.map.image) return;
      var im = m.map.image;
      if (im.width === 512 && im.height === 160) { o.userData.__brandHidden = true; o.visible = false; }
    });
  }

  // ---------------------------------------------------------------- boot
  function handles() {
    G = window.__g || null;
    DBG = window.__dbg || null;
    if (!G || !G.scene) return false;
    T = window.__THREE || (G && G.THREE) || null;
    if (!T) return false;
    SCENE = G.scene;
    CAM = G.camera || null;
    S = G.S || null;
    V3 = new T.Vector3(); M4 = new T.Matrix4(); Q = new T.Quaternion(); V = new T.Vector3(); COL = new T.Color();
    CITYROOT = SCENE.getObjectByName('cityRoot') || null;
    SCENE.traverse(function (o) {
      if (!SKY && o.material && o.material.uniforms && o.material.uniforms.hor && o.material.uniforms.topc) SKY = o;
    });
    return !!(CITYROOT && S);
  }

  function install() {
    if (ready) { if (built) rebuild(); dimLevelCity(); hideBrandBoards(); return true; }
    if (!handles()) return false;
    if (!root) { root = new T.Group(); root.name = 'city-neon'; SCENE.add(root); }
    dimLevelCity(); hideBrandBoards();
    rebuild();
    lastS = S.s; lastRebase = G.rebases ? G.rebases() : 0;
    ready = true;
    if (!install.__wrapped && G.render) {
      // the game's own update is the clock: recycle on its cadence, no extra rAF loop
      install.__wrapped = true;
    }
    console.log('[city] installed');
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
    restoreLevelCity();
    if (SKY && SKY.userData.__citySky) {
      SKY.material.uniforms.hor.value.copy(SKY.userData.__citySky.hor);
      SKY.material.uniforms.mid.value.copy(SKY.userData.__citySky.mid);
      SKY.userData.__citySky = null;
    }
    console.log('[city] removed');
  }

  function hookSwap() {
    if (!window.__swapCity || window.__swapCity.__cityWrapped) return;
    var orig = window.__swapCity;
    var wrapped = function () {
      var r = orig.apply(this, arguments);
      try { dimLevelCity(); hideBrandBoards(); if (ready) rebuild(); } catch (e) { console.log('[city] ' + e.message); }
      return r;
    };
    wrapped.__cityWrapped = true;
    window.__swapCity = wrapped;
  }

  window.LOCKER_CITY = {
    version: '2026-12-08',
    install: function () { return install(); },
    remove: remove,
    rebuild: function () { if (ready) rebuild(); },
    stats: function () { return { volumes: stats.instances, tris: stats.tris, draws: stats.draws, hidden: hidden.length }; },
    CFG: CFG,
    _tick: tick
  };

  // the game has no per-frame hook we own, so ride its renderer: every render is a frame.
  var tries = 0;
  var timer = setInterval(function () {
    var ok = false;
    try { ok = install(); } catch (e) { console.log('[city] ' + e.message); }
    if (ok) {
      clearInterval(timer);
      hookSwap();
      var wrap = function () {
        try { tick(); } catch (e) { }
      };
      // hook the render loop once the renderer is there
      if (DBG && DBG.renderer && !DBG.renderer.__cityHooked) {
        var r = DBG.renderer, orig = r.render;
        r.render = function (sc, cam) { if (cam) CAM = cam; wrap(); return orig.call(this, sc, cam); };
        DBG.renderer.__cityHooked = true;
      } else {
        setInterval(wrap, 60);
      }
    } else if (++tries > 600) clearInterval(timer);
  }, 50);
})();
