export const LV = [0, 1000, 2500, 5000, 8000, 12000]; /* main 01:06 FINAL: boundaries unchanged, the x1.28 scaling is withdrawn */
export const SPD = [[26, 29], [32, 35.5], [39, 43], [48, 51.5], [58, 62], [70, 72.5]]; /* main 01:42 table, from the owner through her: L1 26-29 ... L6 70-72.5 m/s. Boundaries unchanged. */
// level order taken from the reference board the owner is holding: START TRACK, ELEVATED TRACKS, LOOP ZONE,
// SPIRAL TOWER, INDUSTRIAL TUNNEL, THE MEGA RUN. The track generator is gated to match (loops from level 3, spiral from
// level 4, tunnel from level 5) so a level's name describes what is actually in it.
export const NAMES = ['LEVEL 1', 'LEVEL 2', 'LEVEL 3', 'LEVEL 4', 'LEVEL 5', 'LEVEL 6'];
export const NAMES_AR = ['المرحلة ١', 'المرحلة ٢', 'المرحلة ٣', 'المرحلة ٤', 'المرحلة ٥', 'المرحلة ٦'];
// per-level: fog color, horizon, mid, hemi sky, hemi ground, obstacle rate, slots
export const THEME = [
  { fog: 0x0a1024, hor: [.10, .62, .74], mid: [.16, .04, .34], hs: 0x5fe6ff, hg: 0x2a1050, rate: .90 },   // 1 START TRACK  board 01: sunset, warm haze
  { fog: 0x3a2028, hor: [1, .48, .22], mid: [.50, .22, .40], hs: 0xffb08a, hg: 0x2a1828, rate: .92 },   // 2 ELEVATED TRACKS board 02: warm dusk, red neon
  { fog: 0x0e1a2a, hor: [.25, .50, 1], mid: [.10, .18, .45], hs: 0x8ac0ff, hg: 0x101828, rate: .95 },    // 3 LOOP ZONE   board 03: cold blue sky with red rings
  { fog: 0x142a4a, hor: [.3, .55, 1], mid: [.15, .2, .5], hs: 0x7ab4ff, hg: 0x182040, rate: 1.0 },       // 4 SPIRAL TOWER board 04: night blue, orange ramp
  { fog: 0x2a0c08, hor: [1, .28, .12], mid: [.50, .08, .10], hs: 0xff7a4a, hg: 0x200808, rate: 1.0 },    // 5 TUNNEL RUN  board 05: deep red tunnel
  { fog: 0x1a1030, hor: [.55, .30, .95], mid: [.35, .10, .45], hs: 0x9a7aff, hg: 0x140a20, rate: 1.0 }]; // 6 THE MEGA RUN board 06: blue-magenta night with red loops // 6 THE MEGA RUN board 06: blue-magenta night with red loops
