/* neon-cars.js - the traffic. Real car silhouettes read only by their neon outline, ten eras per family.
   Every body is an extruded side profile (bonnet, windscreen rake, roof, rear window rake, boot step, bumper)
   plus wheels, tail lights, a rear window panel with a bright frame, a plate recess and an exhaust. One profile
   generator, driven by an era parameter, so ten eras per family cost ten small geometries and two materials.

   Orientation: the car faces -Z (away from the camera). The player sees its rear: +Z face.
   Era 0 is the newest, era 9 the oldest. */

const FAMILIES = {
  /* long bonnet, upright grille, three-box saloon that goes low and wide with age */
  mercedes: { L: 4.9, W: 1.92, roofH: 1.46, bonnet: 0.30, boot: 0.72, rake: 0.62, era: { roofDrop: 0.10, widthDrop: 0.14, bootRise: 0.10, boxy: 0.55 } },
  /* wedgier, lower roof, sharper tail */
  bmw: { L: 4.8, W: 1.88, roofH: 1.43, bonnet: 0.33, boot: 0.70, rake: 0.70, era: { roofDrop: 0.09, widthDrop: 0.12, bootRise: 0.08, boxy: 0.60 } },
  /* the long one: biggest footprint, flattest roof, most presence */
  maybach: { L: 5.5, W: 2.02, roofH: 1.55, bonnet: 0.32, boot: 0.78, rake: 0.52, era: { roofDrop: 0.10, widthDrop: 0.16, bootRise: 0.12, boxy: 0.50 } },
  /* mid-engined supercar: very low, long tail, cabin far forward */
  ferrari: { L: 4.6, W: 1.98, roofH: 1.19, bonnet: 0.20, boot: 0.62, rake: 0.90, era: { roofDrop: 0.06, widthDrop: 0.10, bootRise: 0.06, boxy: 0.45 }, mid: 0.14 },
  /* wedge: flat planes, cab-forward, the lowest roof of all */
  lamborghini: { L: 4.7, W: 2.00, roofH: 1.14, bonnet: 0.16, boot: 0.60, rake: 1.05, era: { roofDrop: 0.05, widthDrop: 0.08, bootRise: 0.05, boxy: 0.40 }, mid: 0.18 },
  /* two-door: long doors, roof drops into the boot */
  coupe: { L: 4.7, W: 1.90, roofH: 1.34, bonnet: 0.30, boot: 0.68, rake: 0.95, era: { roofDrop: 0.08, widthDrop: 0.12, bootRise: 0.08, boxy: 0.55 } },
  /* open top: no roof behind the screen, so the silhouette is a low deck and a raked screen */
  cabriolet: { L: 4.7, W: 1.90, roofH: 1.30, bonnet: 0.30, boot: 0.66, rake: 0.95, open: 1, era: { roofDrop: 0.08, widthDrop: 0.12, bootRise: 0.08, boxy: 0.55 } },
};

export const CAR_NEON = [0x22d3ee, 0xffc84a, 0xa855f7, 0x22d3ee, 0xffc84a];

export function eraParams(fam, era) {
  const f = FAMILIES[fam], e = Math.max(0, Math.min(9, era | 0)), k = e / 9;   /* k: 0 newest, 1 oldest */
  const g = f.era;
  return {
    fam, era: e,
    L: f.L * (1 + 0.02 * k),                       /* older cars are a touch longer in the nose */
    W: f.W * (1 - g.widthDrop * k),                /* and narrower */
    roofH: f.roofH * (1 - g.roofDrop * (1 - k)),   /* the roof climbs back up with age */
    bonnet: f.bonnet * (1 + 0.45 * k),             /* and the bonnet grows */
    boot: f.boot + g.bootRise * k,                 /* the boot steps up into a box */
    rake: f.rake * (1 - 0.55 * k),                 /* the rear window stands up */
    boxy: g.boxy * k,                              /* how square the shoulders are */
    mid: f.mid || 0,
    open: f.open || 0,
    light: k < 0.25 ? 'led' : k < 0.55 ? 'square' : 'round',   /* thin LED strip, then a square cluster, then round lamps */
    chrome: k > 0.4 ? 1 : 0.4,
  };
}

export function buildNeonCar(THREE, opts = {}) {
  const p = typeof opts.fam === 'string' ? eraParams(opts.fam, opts.era || 0) : eraParams('mercedes', 0);
  const neon = new THREE.Color(opts.color !== undefined ? opts.color : CAR_NEON[0]);
  const L = p.L, W = p.W, roofH = p.roofH, boot = p.boot, rake = p.rake, bonnet = p.bonnet;

  /* ---- side profile, rear at +Z, front at -Z, extruded across the width ---- */
  const zr = L * 0.5, zf = -L * 0.5;
  const bootFront = zr - L * 0.30;                  /* base of the rear window */
  const roofRear = zr - L * (0.30 + 0.10 * rake);
  const roofFront = zf + L * (0.24 + 0.10 * (1 - rake));
  const bonnetBase = zf + L * (0.20 + bonnet * 0.55);
  const boxy = p.boxy;
  const P = [
    [zr, 0.16],                                   /* rear bottom */
    [zr + 0.02 * boxy, 0.52],                     /* bumper face */
    [zr - 0.02, boot],                            /* boot lid rear edge */
    [bootFront, boot + 0.02],                     /* boot lid front */
    [roofRear, roofH],                            /* rear window top */
    [roofFront, roofH + 0.01],                    /* roof front */
    [bonnetBase, roofH * 0.62],                   /* windscreen base */
    [zf + L * 0.12, roofH * 0.56 + 0.02],         /* bonnet */
    [zf + 0.02, roofH * 0.46],                    /* nose top */
    [zf, 0.30],                                   /* nose face */
    [zf, 0.16],                                   /* front bottom */
  ];
  const shape = new THREE.Shape();
  shape.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length; i++) shape.lineTo(P[i][0], P[i][1]);
  shape.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false, curveSegments: 1 });
  bodyGeo.translate(0, 0, -W / 2);
  bodyGeo.rotateY(Math.PI / 2);                    /* the profile is in XZ now: length along Z, width along X */
  bodyGeo.computeVertexNormals();

  const g = new THREE.Group();

  /* body: near-black, the shape is carried by the outline */
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0a0b12, roughness: .38, metalness: .55, emissive: 0x05060a });
  const body = new THREE.Mesh(bodyGeo, bodyMat); g.add(body);

  /* neon outline of the whole silhouette */
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(bodyGeo, 25),
    new THREE.LineBasicMaterial({ color: neon, transparent: true, opacity: .95 }));
  edges.scale.setScalar(1.004); g.add(edges);

  /* ---- rear window: a darker panel with a bright frame, set into the rear face ---- */
  const winW = W * 0.74, winH = Math.max(0.16, (roofH - boot) * 0.62);
  const winGeo = new THREE.PlaneGeometry(winW, winH);
  const winMat = new THREE.MeshBasicMaterial({ color: 0x03040a });
  const win = new THREE.Mesh(winGeo, winMat);
  win.position.set(0, boot + (roofH - boot) * 0.45, bootFront + (roofRear - bootFront) * 0.45 + 0.02);
  win.rotation.x = -Math.atan2(roofH - boot, roofRear - bootFront) + Math.PI / 2;
  win.rotation.x = 0; win.rotation.y = 0; win.rotation.z = 0;
  win.rotation.x = -0.5 * rake;                    /* follows the rear screen rake */
  g.add(win);
  const winFrame = new THREE.LineSegments(new THREE.EdgesGeometry(winGeo), new THREE.LineBasicMaterial({ color: neon }));
  winFrame.position.copy(win.position); winFrame.rotation.copy(win.rotation); winFrame.scale.setScalar(1.02); g.add(winFrame);

  /* ---- tail lights: always red, the one colour that means "in front of you" ---- */
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2a18, toneMapped: false });
  const ly = boot * 0.72;
  const lw = p.light === 'led' ? winW * 0.46 : p.light === 'square' ? 0.26 : 0.17;
  const lh = p.light === 'led' ? 0.055 : p.light === 'square' ? 0.13 : 0.15;
  for (const sx of [-1, 1]) {
    let geo;
    if (p.light === 'round') geo = new THREE.CylinderGeometry(lh * 0.5, lh * 0.5, 0.05, 12).rotateX(Math.PI / 2);
    else geo = new THREE.BoxGeometry(lw, lh, 0.05);
    const tl = new THREE.Mesh(geo, tailMat);
    tl.position.set(sx * (W * 0.5 - lw * 0.5 - 0.06), ly, zr + 0.02);
    g.add(tl);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(lw * 2.1, lh * 2.4),
      new THREE.MeshBasicMaterial({ map: opts.haloTex || null, color: 0xff2a18, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.position.set(tl.position.x, ly, zr + 0.04); g.add(halo);
  }

  /* number plate recess and rear bumper line */
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.14), new THREE.MeshBasicMaterial({ color: 0x1a1c26 }));
  plate.position.set(0, boot * 0.42, zr + 0.021); g.add(plate);
  const plateLine = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.52, 0.14)), new THREE.LineBasicMaterial({ color: neon, transparent: true, opacity: .55 }));
  plateLine.position.copy(plate.position); g.add(plateLine);
  const bumper = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W * 0.98, 0.10, 0.02)), new THREE.LineBasicMaterial({ color: neon, transparent: true, opacity: .45 }));
  bumper.position.set(0, 0.34, zr + 0.015); g.add(bumper);

  /* exhaust / diffuser */
  const exMat = new THREE.MeshBasicMaterial({ color: 0x2a2c38 });
  for (const sx of [-1, 1]) {
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.10, 8).rotateX(Math.PI / 2), exMat);
    ex.position.set(sx * 0.34, 0.20, zr + 0.01); g.add(ex);
  }

  /* ---- wheels: tyres that meet the road ---- */
  const tyreMat = new THREE.MeshStandardMaterial({ color: 0x08080c, roughness: .95, metalness: 0 });
  const rimMat = new THREE.MeshBasicMaterial({ color: neon, transparent: true, opacity: .5 });
  const R = 0.34, wb = L * 0.30;
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) {
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.22, 14).rotateZ(Math.PI / 2), tyreMat);
    tyre.position.set(sx * (W * 0.5 - 0.05), R, sz * wb); g.add(tyre);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 0.55, 0.022, 6, 14).rotateY(Math.PI / 2), rimMat);
    rim.position.set(sx * (W * 0.5 - 0.03), R, sz * wb); g.add(rim);
  }

  g.userData = { fam: p.fam, era: p.era, len: L, width: W, height: roofH, neon: neon.getHex(), params: p };
  return g;
}
