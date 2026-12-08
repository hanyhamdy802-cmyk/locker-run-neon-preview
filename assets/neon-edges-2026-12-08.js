/*
  Neon architectural edge pass - 2026-12-08
  ------------------------------------------------------------------
  The city is drawn as flat black silhouettes: the buildings have no
  lit edges, so the frame reads as a cut-out instead of the neon
  architecture Hany asked for ("hard clear lines that draw the
  architectural detail, with a soft graduated glow").

  This module adds one full-screen pass to the existing composer,
  inserted straight after the scene render and before the bloom pass,
  so the lines it draws are the thing the bloom then glows.

  It is a luminance sobel with a soft knee: every hard change in the
  frame - a building silhouette against the sky, a ledge, a window
  frame, a parapet - becomes a thin bright line. No geometry, no model
  and no track file is touched, and the pass can be removed by deleting
  the script tag from index.html.

  It reuses the composer's own full-screen quad and shader material
  class rather than importing three classes, because the game ships a
  tree-shaken three build that does not export everything.

  Tuning lives in CFG below.
*/
const CFG = {
  edge: 0.42,
  knee: 0.055,
  soft: 0.08,
  colour: [0.50, 0.90, 1.00],
  floor: 0.085,
  dist: 1.5,
};

const vert = `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const frag = `
uniform sampler2D tDiffuse;
uniform vec2 uTexel;
uniform float uEdge, uKnee, uSoft, uFloor, uDist;
uniform vec3 uColour;
varying vec2 vUv;

float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float sampleLum(vec2 uv){ return lum(texture2D(tDiffuse, uv).rgb); }

void main(){
  vec4 src = texture2D(tDiffuse, vUv);
  vec2 d = uTexel * uDist;

  float l  = sampleLum(vUv + vec2(-d.x, 0.0));
  float r  = sampleLum(vUv + vec2( d.x, 0.0));
  float up = sampleLum(vUv + vec2(0.0,  d.y));
  float dn = sampleLum(vUv + vec2(0.0, -d.y));

  float g = max(abs(r - l), abs(up - dn));
  float line = smoothstep(uKnee, uKnee + uSoft, g);

  float here = lum(src.rgb);
  float around = max(here, max(max(l, r), max(up, dn)));
  line *= smoothstep(uFloor, uFloor + 0.05, around);

  gl_FragColor = vec4(src.rgb + uColour * (line * uEdge), src.a);
}
`;

/* ------------------------------------------------------------------
   No shadow, no vignette, no deck banding.
   ------------------------------------------------------------------
   Hany's rule is that nothing in this game casts or paints a shadow:
   "remove any shadow from the game, if a shadow stays it covers the
   road and can cause a glitch". Three things were still darkening the
   road:

   1. the grade pass multiplies the frame by a soft vignette
      (x *= 1 - 0.10*uAmt*dot(q,q)), which reads as dark wedges in the
      corners and under the player. The term is removed here rather
      than in the bundle so it survives a rebuild.
   2. the deck is a MeshStandardMaterial lit per 2 m quad, so each quad
      shades slightly differently and the road reads as light bands
      every couple of metres. The deck is swapped for an unlit material
      with the same texture, which is exactly "matte black, defined only
      by the neon edges".
   3. the road sheen plane (an additive teal wash) is pinned off.
*/
function killVignette(composer) {
  for (const p of composer.passes) {
    const m = p.material;
    if (!m || !m.fragmentShader || m.fragmentShader.indexOf('uAmt') === -1) continue;
    if (m.__noVignette) continue;
    const before = m.fragmentShader;
    m.fragmentShader = before.replace(
      /vec2\s+q\s*=\s*vUv\s*-\s*0\.5\s*;\s*x\s*\*=\s*1\.0\s*-\s*0\.10\s*\*\s*uAmt\s*\*\s*dot\(q\s*,\s*q\)\s*;/,
      ''
    );
    if (m.fragmentShader === before) {
      console.log('[neon-edges] vignette term not found, shader left alone');
    } else {
      m.__noVignette = true;
      m.needsUpdate = true;
      console.log('[neon-edges] vignette removed');
    }
  }
}

function flattenDeck() {
  const dbg = window.__dbg;
  if (!dbg || !dbg.scene || !dbg.roadMat || dbg.__deckFlat) return;
  const road = dbg.roadMat;
  let basic = null;
  dbg.scene.traverse((o) => {
    if (!basic && o.material && o.material.isMeshBasicMaterial && o.material.map) basic = o.material;
  });
  if (!basic) return;
  const flat = basic.clone();
  flat.map = road.map || null;
  flat.color.setHex(0x0a0a0b);
  flat.fog = true;
  flat.transparent = false;
  flat.depthWrite = true;
  let n = 0;
  dbg.scene.traverse((o) => {
    if (o.isMesh && o.material === road) { o.material = flat; n++; }
  });
  if (n) {
    dbg.__deckFlat = flat;
    console.log('[neon-edges] deck flattened on ' + n + ' meshes');
  }
  if (dbg.roadSheenMat) dbg.roadSheenMat.opacity = 0;
}

/* The road is not allowed a light pool. Each chunk lays a full-width
   additive white plane on the deck (blending 2, opacity 1, ~10.8 m wide)
   which brightens the road around the player and reads as a pool of
   light under his feet - the thing he asked us to remove. The thin cyan
   edge strips stay; only the full-width white pool goes. */
function killRoadPool() {
  const dbg = window.__dbg;
  if (!dbg || !dbg.scene || dbg.__poolKilled) return;
  let n = 0;
  dbg.scene.traverse((o) => {
    const m = o.material;
    if (!o.isMesh || !m || !m.isMeshBasicMaterial) return;
    if (m.blending !== 2 || m.map) return;
    const c = m.color;
    if (!c || c.r < 0.95 || c.g < 0.95 || c.b < 0.95) return;
    const g = o.geometry;
    if (g.boundingBox === null) g.computeBoundingBox && g.computeBoundingBox();
    const bb = g.boundingBox;
    if (!bb) return;
    if (bb.max.x - bb.min.x < 8) return;
    o.visible = false;
    n++;
  });
  if (n) { dbg.__poolKilled = true; console.log('[neon-edges] road light pool off on ' + n + ' meshes'); }
}

/* ------------------------------------------------------------------
   Every level in the neon palette.
   ------------------------------------------------------------------
   The six eras were each art-directed on their own: level 2 is tan and
   beige under an orange sky, level 3 is rust and so on. Hany's rule is
   that every level is matte black defined only by neon
   ("المراحل كلها هتبقي اسود مطفي متحدد بالنيون بس خطوط هاديه").

   Rather than hand-editing six palettes, this normalises whatever the
   era builder produced: every surface is pushed to a cool near-black of
   the same relative brightness, and every emissive is pulled to a calm
   cool white at reduced strength. Warm beige becomes dark, lit windows
   stay lit but stop shouting, and the neon edge pass draws the shape.

   Applied to the city group only, so the player, the cars and the UI
   are untouched. Re-applied on every city swap.
*/
const NEON = {
  base: [0.72, 0.82, 1.0],   // cool tint of the black
  baseMin: 0.012,
  baseMax: 0.085,
  lit: [0.55, 0.86, 1.0],    // calm neon white for anything emissive
  litGain: 0.55,
};

function luminance(r, g, b) { return 0.2126 * r + 0.7152 * g + 0.0722 * b; }

function neonise(root) {
  if (!root || !root.traverse) return 0;
  const done = new Set();
  let n = 0;
  root.traverse((o) => {
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of mats) {
      if (!m || !m.color || done.has(m)) continue;
      if (m.isMeshBasicMaterial && !m.emissive) {
        // glow strips and additive overlays keep their colour, they are the neon
        if (m.blending === 2) continue;
      }
      done.add(m);
      n++;
      const c = m.color;
      const L = luminance(c.r, c.g, c.b);
      const t = Math.min(NEON.baseMax, NEON.baseMin + L * 0.11);
      c.setRGB(NEON.base[0] * t, NEON.base[1] * t, NEON.base[2] * t);
      if (m.emissive) {
        const e = m.emissive;
        const eL = luminance(e.r, e.g, e.b);
        if (eL > 0.02) {
          const k = Math.min(1, eL * NEON.litGain);
          e.setRGB(NEON.lit[0] * k, NEON.lit[1] * k, NEON.lit[2] * k);
          m.emissiveIntensity = Math.min(m.emissiveIntensity || 1, 1.15);
        } else {
          e.setRGB(0, 0, 0);
        }
      }
      m.needsUpdate = true;
    }
  });
  return n;
}

const SKY = {
  hor: [0.06, 0.10, 0.20],
  mid: [0.10, 0.07, 0.22],
  topc: [0.015, 0.02, 0.045],
};

function neonSky() {
  const dbg = window.__dbg;
  if (!dbg || !dbg.scene) return;
  dbg.scene.traverse((o) => {
    const m = o.material;
    if (!m || !m.uniforms || !m.uniforms.hor || !m.uniforms.topc) return;
    for (const key of ['hor', 'mid', 'topc']) {
      const u = m.uniforms[key];
      if (!u || !u.value) continue;
      const v = u.value;
      const c = SKY[key];
      if (typeof v.setRGB === 'function') v.setRGB(c[0], c[1], c[2]);
      else if (typeof v.set === 'function') v.set(c[0], c[1], c[2]);
    }
  });
}

function neoniseCity() {
  const dbg = window.__dbg;
  if (!dbg || !dbg.scene) return;
  let group = null;
  dbg.scene.traverse((o) => {
    if (!group && o.name && String(o.name).indexOf('city-') === 0) group = o;
  });
  if (!group) return;
  const n = neonise(group);
  neonSky();
  if (!dbg.__neonCity) {
    dbg.__neonCity = true;
    console.log('[neon-edges] city normalised to the neon palette (' + n + ' materials)');
  }
}

function hookCity() {
  if (window.__swapCity && !window.__swapCity.__neonWrapped) {
    const orig = window.__swapCity;
    const wrapped = function () {
      const g = orig.apply(this, arguments);
      try { neonise(g); neonSky(); } catch (e) { console.log('[neon-edges] ' + e.message); }
      return g;
    };
    wrapped.__neonWrapped = true;
    window.__swapCity = wrapped;
  }
  neoniseCity();
}

function findQuad(composer) {
  for (const p of composer.passes) {
    for (const key of Object.keys(p)) {
      const v = p[key];
      if (v && typeof v.render === 'function' && v.material && typeof v.dispose === 'function') {
        return { quad: v, material: v.material, cls: v.constructor };
      }
    }
  }
  return null;
}

function install() {
  const dbg = window.__dbg;
  if (!dbg || !dbg.composer || !dbg.composer.passes) return false;
  const composer = dbg.composer;
  if (composer.__neonEdges) return true;

  const found = findQuad(composer);
  if (!found) return false;

  const Mat = found.material.constructor;
  const texel = found.material.uniforms && found.material.uniforms.uTexel
    ? found.material.uniforms.uTexel.value.clone()
    : { x: 1 / 480, y: 1 / 854 };

  const material = new Mat({
    uniforms: {
      tDiffuse: { value: null },
      uTexel: { value: texel },
      uEdge: { value: CFG.edge },
      uKnee: { value: CFG.knee },
      uSoft: { value: CFG.soft },
      uFloor: { value: CFG.floor },
      uDist: { value: CFG.dist },
      uColour: { value: { r: CFG.colour[0], g: CFG.colour[1], b: CFG.colour[2] } },
    },
    vertexShader: vert,
    fragmentShader: frag,
    depthTest: false,
    depthWrite: false,
  });

  const quad = new found.cls(material);

  const pass = {
    enabled: true,
    needsSwap: true,
    material,
    render(rnd, writeBuffer, readBuffer) {
      const w = readBuffer.width, h = readBuffer.height;
      const t = material.uniforms.uTexel.value;
      if (t && typeof t.set === 'function') t.set(1 / w, 1 / h);
      // keep the line one CSS pixel wide on a 2x phone buffer
      const dpr = window.devicePixelRatio || 1;
      material.uniforms.uDist.value = CFG.dist * dpr;
      material.uniforms.tDiffuse.value = readBuffer.texture;
      const prev = rnd.getRenderTarget();
      rnd.setRenderTarget(writeBuffer);
      quad.render(rnd);
      rnd.setRenderTarget(prev);
    },
  };

  composer.passes.splice(1, 0, pass);
  killVignette(composer);
  setTimeout(flattenDeck, 1500);
  setTimeout(killRoadPool, 1700);
  setTimeout(hookCity, 1800);
  setInterval(hookCity, 4000);
  composer.__neonEdges = pass;
  window.__neonEdges = pass;
  console.log('[neon-edges] installed before bloom');
  return true;
}

let tries = 0;
const timer = setInterval(() => {
  let ok = false;
  try { ok = install(); } catch (e) { console.log('[neon-edges] ' + e.message); clearInterval(timer); return; }
  if (ok || ++tries > 200) clearInterval(timer);
}, 50);
