# City corridor fix (route 2: segments anchored on the track)

Measured on a4b4788 / review build, 2026-12-07:
road centreline vs the city's straight local axis, > 7 m half-width:
L1 90% @200 m / 100% @450 m (worst 155.8 / 390.9 m)
L2 87% / 100% (153.5 / 359.9)
L3 92% / 100% (136.1 / 368.2)
L4 87% / 93% (145.8 / 357.8)
L5 100% / 100% (123.1 / 330.9)
L6 not sampled.

Cause: buildCity(l, {roadHalfWidth: HALF, length: 900}) builds one straight strip in local
space (buildings at local x beyond roadHalf, z = -12 - i*15.5 ...), and swapCity() pins the whole
group to the player every frame (cityRoot.position = sample(S.s).p, rotation from the tangent).
The builder never sees the curve.

## Why plain repetition does not work
Each module returns one group holding backdrop (sea shader, land slab, promenade, kerbs, sea wall,
beach wedge, palms) AND street content (buildings, landmarks, lights, lamps). Calling build() N times
duplicates the sea and the shoreline.

## Implementation
1. In each src/cities/0N-*.js: return two groups from build(), `group` (backdrop, unchanged content)
   and `street` (every building/landmark/lamp/palm loop). The Batch helper merges per material inside
   each group, so this is a matter of tagging what each B.* call belongs to, not rewriting placement.
2. In src/main.js swapCity(): keep one backdrop group pinned as today; build the street in segments of
   ~120 m anchored on sample(S.s + k*120) with that frame's tangent, local -z along the tangent.
3. Re-anchor street segments per frame in the same block that moves cityRoot (main.js ~1274).
4. cityBig / module-sky hiding logic must keep working on both groups.

## Constraints from main
- Frame time measured at the worst segment before and after; if the delta is bad, use fewer/longer
  segments or merge per segment by material. Do not trade phone frame rate for the fix.
- Nothing visible changes except the road staying in the street: same buildings, materials, feel.

## Fog (queued behind the corridor)
Runtime fog colour is #ffdba0 (per-level hor * 1.35, __fogK undefined -> default). Bring it to night
(no brighter than the road, #2e221c..#3c3639) at the source of the colour, keep density 0.0035.
Exposure 0.95 and anisotropy 16 are already in 30f0337.
