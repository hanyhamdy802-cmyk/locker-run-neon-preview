/* neon-runner.js - the player as the owner's character sheet (WhatsApp 00:56, «انا عايزو زي ده»):
   a black figure drawn entirely by a glowing red outline, smooth featureless ovoid head, plain short-sleeve
   t-shirt, baggy cargo joggers with a flap pocket on each thigh, two white drawstrings at the waist, chunky
   high-top sneakers. Built as simple solids; the light is a fresnel rim on every silhouette edge over a
   near-black base, plus an inflated backface shell in red so the glow sits outside the body like the sheet.
   Faces -Z (the direction of travel), back to the camera. The run cycle is procedural: legs and arms swing
   in antiphase, knees fold on the back swing, torso bobs and leans slightly forward. */

const VS = `
varying vec3 vN; varying vec3 vV;
void main() {
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

const FS_BODY = `
uniform vec3 uBase; uniform vec3 uRim; uniform float uPower; uniform float uGain; uniform float uFill;
varying vec3 vN; varying vec3 vV;
void main() {
  float d = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);
  float rim = pow(1.0 - d, uPower);
  vec3 col = uBase + uRim * (rim * uGain + uFill * (1.0 - d));
  gl_FragColor = vec4(col, 1.0);
}`;

const FS_SHELL = `
uniform vec3 uRim; uniform float uPower; uniform float uGain;
varying vec3 vN; varying vec3 vV;
void main() {
  float d = abs(dot(normalize(vN), normalize(vV)));
  float rim = pow(1.0 - d, uPower);
  gl_FragColor = vec4(uRim * rim * uGain, rim);
}`;

export function buildNeonRunner(THREE) {
  const RIM = new THREE.Color(0xff2a1a);
  const bodyMat = new THREE.ShaderMaterial({
    uniforms: {
      uBase: { value: new THREE.Color(0x020204) }, uRim: { value: RIM },
      uPower: { value: 5.0 }, uGain: { value: 0.62 }, uFill: { value: 0.015 },
    },
    vertexShader: VS, fragmentShader: FS_BODY,
  });
  const shellMat = new THREE.ShaderMaterial({
    uniforms: { uRim: { value: RIM }, uPower: { value: 5.5 }, uGain: { value: 0.20 } },
    vertexShader: VS, fragmentShader: FS_SHELL,
    side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  });
  const stringMat = new THREE.MeshBasicMaterial({ color: 0xf2f4ff });

  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);

  const solid = (geo, mat) => new THREE.Mesh(geo, mat);
  /* every body part also gets a slightly inflated backface shell: the glow lives outside the silhouette */
  const haloMat = new THREE.ShaderMaterial({
    uniforms: { uRim: { value: RIM }, uPower: { value: 2.4 }, uGain: { value: 0.075 } },
    vertexShader: VS, fragmentShader: FS_SHELL,
    side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  });
  const add = (parent, geo, mat, shellScale = 1.025) => {
    const m = solid(geo, mat || bodyMat); parent.add(m);
    if (shellScale > 1) {
      const s = solid(geo, shellMat); s.scale.setScalar(shellScale); parent.add(s);
      const h = solid(geo, haloMat); h.scale.setScalar(shellScale * 1.09); parent.add(h);   /* the outer bleed: dim, wide, additive */
      m.userData.shell = s;
    }
    return m;
  };

  /* ---- head: smooth featureless ovoid, no face ---- */
  const headGeo = new THREE.SphereGeometry(0.112, 24, 18);
  const head = add(body, headGeo, bodyMat, 1.07);
  head.position.set(0, 1.625, -0.005); head.scale.set(0.97, 1.20, 1.02);
  if (head.userData.shell) { head.userData.shell.position.copy(head.position); head.userData.shell.scale.set(1.07, 1.24, 1.10); }
  const neck = add(body, new THREE.CylinderGeometry(0.055, 0.062, 0.09, 12), bodyMat, 1.05);
  neck.position.set(0, 1.50, 0);

  /* ---- torso: plain short-sleeve t-shirt, broad shoulders, hanging slightly forward ---- */
  const torso = add(body, new THREE.CylinderGeometry(0.163, 0.145, 0.50, 20, 1), bodyMat, 1.05);
  torso.position.set(0, 1.275, 0); torso.scale.set(1.10, 1, 0.78);
  const yoke = add(body, new THREE.SphereGeometry(0.175, 20, 12), bodyMat, 1.05);
  yoke.position.set(0, 1.465, 0); yoke.scale.set(1.10, 0.50, 0.78);
  const hips = add(body, new THREE.CylinderGeometry(0.152, 0.165, 0.20, 16), bodyMat, 1.05);
  hips.position.set(0, 0.995, 0); hips.scale.set(1.10, 1, 0.86);

  /* garment edges: each one is its own thin rim-lit band, so the rim light draws the seam instead of one body outline. */
  const band = (parent, y, r, h, sx = 1, sz = 1) => {
    const b = add(parent, new THREE.CylinderGeometry(r, r, h, 18, 1, true), bodyMat, 1.03);
    b.position.y = y; b.scale.set(sx, 1, sz); return b;
  };
  band(body, 1.045, 0.158, 0.028, 1.10, 0.80);            /* t-shirt hem across the waist */
  band(body, 1.492, 0.082, 0.020, 1.10, 0.90);            /* neckline */
  band(body, 0.995, 0.168, 0.030, 1.12, 0.86);            /* jogger waistband, its gathered fold */
  /* two white drawstrings at the waist, hanging in front */
  for (const sx of [-0.045, 0.045]) {
    const st = solid(new THREE.CylinderGeometry(0.011, 0.011, 0.155, 6), stringMat);
    st.position.set(sx, 0.915, -0.132); body.add(st);
    const tip = solid(new THREE.CylinderGeometry(0.016, 0.016, 0.028, 6), stringMat);
    tip.position.set(sx, 0.838, -0.132); body.add(tip);
  }

  /* ---- arms: short sleeves, hanging slightly forward, hands as simple solids ---- */
  const arms = {};
  for (const side of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(side * 0.188, 1.445, 0.01); body.add(sh);
    const cap = add(sh, new THREE.SphereGeometry(0.098, 12, 9), bodyMat, 1.05);
    cap.position.set(0, -0.01, 0); cap.scale.set(1, 0.95, 1);
    const upper = add(sh, new THREE.CylinderGeometry(0.058, 0.052, 0.31, 18), bodyMat, 1.04);
    upper.position.set(0, -0.17, 0);
    const sleeve = add(sh, new THREE.CylinderGeometry(0.088, 0.078, 0.135, 14), bodyMat, 1.05);
    sleeve.position.set(0, -0.075, 0);
    const cuffS = add(sh, new THREE.CylinderGeometry(0.080, 0.080, 0.022, 16, 1, true), bodyMat, 1.03);
    cuffS.position.set(0, -0.146, 0);                        /* sleeve opening */
    const el = new THREE.Group(); el.position.set(0, -0.32, 0); sh.add(el);
    const fore = add(el, new THREE.CylinderGeometry(0.050, 0.043, 0.29, 18), bodyMat, 1.04);
    fore.position.set(0, -0.135, 0);
    const hand = add(el, new THREE.SphereGeometry(0.058, 10, 8), bodyMat, 1.05);
    hand.position.set(0, -0.295, 0); hand.scale.set(0.9, 1.25, 0.7);
    arms[side < 0 ? 'L' : 'R'] = { sh, el };
  }

  /* ---- legs: baggy cargo joggers, flap pocket on each thigh, chunky high-top sneakers ---- */
  const legs = {};
  for (const side of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(side * 0.122, 0.965, 0); root.add(hip); /* main 01:12 (owner: the legs were fused into one column): stance widened so the gap survives at 390 px */
    const thigh = add(hip, new THREE.CylinderGeometry(0.116, 0.099, 0.47, 20), bodyMat, 1.05);
    thigh.position.set(0, -0.235, 0);
    /* the sheet's large cargo pocket, flap and all, on the outside of each thigh */
    const pk = add(hip, new THREE.BoxGeometry(0.055, 0.155, 0.115), bodyMat, 1.04);
    pk.position.set(side * 0.110, -0.30, -0.012);
    const flap = add(hip, new THREE.BoxGeometry(0.062, 0.045, 0.125), bodyMat, 1.04);
    flap.position.set(side * 0.110, -0.212, -0.012);
    const knee = new THREE.Group(); knee.position.set(0, -0.45, 0); hip.add(knee);
    const shin = add(knee, new THREE.CylinderGeometry(0.099, 0.068, 0.44, 20), bodyMat, 1.05);
    shin.position.set(0, -0.215, 0);
    const cuff = add(knee, new THREE.CylinderGeometry(0.078, 0.070, 0.075, 14), bodyMat, 1.05);
    cuff.position.set(0, -0.435, 0);
    const cuffE = add(knee, new THREE.CylinderGeometry(0.074, 0.074, 0.020, 16, 1, true), bodyMat, 1.03);
    cuffE.position.set(0, -0.470, 0);                        /* ankle cuff edge */
    const crease = add(knee, new THREE.CylinderGeometry(0.101, 0.101, 0.016, 16, 1, true), bodyMat, 1.03);
    crease.position.set(0, -0.075, 0);                       /* the crease across the knee */
    /* high-top sneaker: sole, upper, collar, toe cap */
    const foot = new THREE.Group(); foot.position.set(0, -0.49, 0); knee.add(foot);
    const sole = add(foot, new THREE.BoxGeometry(0.145, 0.052, 0.315), bodyMat, 1.04);
    sole.position.set(0, 0.028, -0.055);
    const upper = add(foot, new THREE.BoxGeometry(0.138, 0.105, 0.30), bodyMat, 1.05);
    upper.position.set(0, 0.10, -0.055);
    const collar = add(foot, new THREE.BoxGeometry(0.132, 0.10, 0.135), bodyMat, 1.05);
    collar.position.set(0, 0.175, 0.025);
    const toe = add(foot, new THREE.SphereGeometry(0.075, 12, 10), bodyMat, 1.04);
    toe.position.set(0, 0.075, -0.195); toe.scale.set(0.92, 0.75, 0.85);
    const soleEdge = add(foot, new THREE.BoxGeometry(0.150, 0.020, 0.320), bodyMat, 1.02);
    soleEdge.position.set(0, 0.004, -0.055);                  /* sole edge */
    for (let li = 0; li < 4; li++) {                          /* laces across the tongue */
      const lace = add(foot, new THREE.BoxGeometry(0.105, 0.012, 0.014), bodyMat, 1.02);
      lace.position.set(0, 0.145 - li * 0.026, -0.10 + li * 0.030);
    }
    legs[side < 0 ? 'L' : 'R'] = { hip, knee, foot };
  }

  /* the sheet's proportions in metres, feet at y = 0, head top at 1.75 */
  const H = 1.75;

  let phase = 0, slideMix = 0;
  function update(dt, speed, sliding) {
    const v = Math.max(0, speed || 0);
    /* slide: the player drops low and the legs shoot forward, so the duck reads instantly from behind */
    slideMix += ((sliding ? 1 : 0) - slideMix) * Math.min(1, dt * 18);
    if (slideMix > 0.002) {
      const m = slideMix;
      root.position.y = -0.42 * m;
      body.rotation.x = 0.62 * m;
      legs.L.hip.rotation.x = -1.05 * m; legs.R.hip.rotation.x = -0.85 * m;
      legs.L.knee.rotation.x = -0.55 * m; legs.R.knee.rotation.x = -0.35 * m;
      legs.L.foot.rotation.x = 0.35 * m; legs.R.foot.rotation.x = 0.30 * m;
      arms.L.sh.rotation.x = -0.9 * m; arms.R.sh.rotation.x = -0.8 * m;
      arms.L.el.rotation.x = -0.7 * m; arms.R.el.rotation.x = -0.6 * m;
      if (m > 0.5) return;
    } else { root.position.y = 0; }
    const freq = 2.3 + v * 0.135;
    phase += dt * freq;
    const s = Math.sin(phase), c = Math.cos(phase);
    const amp = 0.72 + Math.min(0.16, v * 0.004);
    legs.L.hip.rotation.x = s * amp;
    legs.R.hip.rotation.x = -s * amp;
    /* the stride opens the gap as it swings: from behind you read two legs, not one column */
    legs.L.hip.rotation.z = -0.055 - Math.abs(s) * 0.045;
    legs.R.hip.rotation.z = 0.055 + Math.abs(s) * 0.045;
    legs.L.knee.rotation.x = -Math.max(0, -Math.sin(phase - 0.5)) * 1.15;
    legs.R.knee.rotation.x = -Math.max(0, -Math.sin(phase + Math.PI - 0.5)) * 1.15;
    legs.L.foot.rotation.x = 0.12 + Math.max(0, s) * 0.25;
    legs.R.foot.rotation.x = 0.12 + Math.max(0, -s) * 0.25;
    arms.L.sh.rotation.x = -s * amp * 0.85 - 0.10;
    arms.R.sh.rotation.x = s * amp * 0.85 - 0.10;
    arms.L.el.rotation.x = -1.05 - Math.max(0, -s) * 0.45;
    arms.R.el.rotation.x = -1.05 - Math.max(0, s) * 0.45;
    arms.L.sh.rotation.z = -0.06; arms.R.sh.rotation.z = 0.06;
    body.position.y = Math.abs(c) * 0.035;
    body.rotation.x = -0.17;
    body.rotation.z = s * 0.03;
  }

  root.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  return { group: root, update, height: H, parts: { body, head, torso, hips, arms, legs } };
}
