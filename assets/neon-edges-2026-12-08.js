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
  knee: 0.125,
  soft: 0.10,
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
      material.uniforms.tDiffuse.value = readBuffer.texture;
      const prev = rnd.getRenderTarget();
      rnd.setRenderTarget(writeBuffer);
      quad.render(rnd);
      rnd.setRenderTarget(prev);
    },
  };

  composer.passes.splice(1, 0, pass);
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
