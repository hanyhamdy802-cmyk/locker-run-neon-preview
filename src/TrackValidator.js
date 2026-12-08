// Validates generated centerline points against section 4.2 limits (comfort 3g is a guideline per owner decision).
export function validateTrack(pts, speedAt, levelAt, C) {
  const bad = []; let wrong = 0; let maxBank = 0, maxPitch = 0, maxLat = 0, n = 0;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], v = speedAt(a.s);
    const bank = Math.abs(a.roll) * 180 / Math.PI; if (a.kind !== 'loop') { maxBank = Math.max(maxBank, bank); if (bank > C.maxBankDeg + 0.5) bad.push({ i, why: 'bank ' + bank.toFixed(1) }); }
    if (a.kind !== 'loop') { const pt = Math.abs(a.pitch) * 180 / Math.PI; maxPitch = Math.max(maxPitch, pt); if (pt > 25 + 0.5) bad.push({ i, why: 'pitch ' + pt.toFixed(1) }); }
    const lat = v * v * Math.abs(a.k) / C.g; // v^2*k/g (was divided by g twice) maxLat = Math.max(maxLat, lat); n++;
    if (a.kind !== 'loop' && Math.abs(a.k) > 1e-4 && 1 / Math.abs(a.k) < 28) bad.push({ i, why: 'radius ' + (1 / Math.abs(a.k)).toFixed(1) });
    if (a.kind !== 'loop' && Math.abs(a.k) > .008 && Math.abs(a.roll) > 5 * Math.PI / 180 && a.roll * a.k > 0) { if (++wrong === 25) bad.push({ i, why: 'bank against curve (sustained 50 m)' }); } else wrong = 0; // roll lags k after a sign flip, so only a sustained mismatch counts
    const gap = a.p.distanceTo(b.p); if (Math.abs(gap - C.segmentStep) > 0.05) bad.push({ i, why: 'gap ' + gap });
    const ang = Math.acos(Math.min(1, a.F.dot(b.F))) * 180 / Math.PI; if (ang > 6) bad.push({ i, why: 'tangent jump ' + ang.toFixed(2) + ' deg' });
    const ua = Math.acos(Math.min(1, a.U.dot(b.U))) * 180 / Math.PI; if (ua > 6) bad.push({ i, why: 'up jump ' + ua.toFixed(2) + ' deg' }); }
  return { points: n, maxBankDeg: +maxBank.toFixed(1), maxPitchDeg: +maxPitch.toFixed(1), maxLateralG_designSpeed: +maxLat.toFixed(2), violations: bad.length, first: bad.slice(0, 5) };
}
