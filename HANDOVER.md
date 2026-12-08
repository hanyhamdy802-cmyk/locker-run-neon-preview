# LOCKER RUN neon restyle - handover

Read this before touching anything. It carries the owner's decisions and the reasons, so nothing here gets
reversed without knowing why it was made.

## What this build is

`/downloads/lr-src` is the neon restyle of Hany's game, built from his real source. It is a SKIN on the existing
curved-road build: same roads, curves, screens and layout. Nothing is re-laid-out.

- Source of truth for the look: Hany's own messages (see "Owner's words" below). They outrank any taste call.
- Build: `./node_modules/.bin/vite build` (there is no npm script). Output in `dist/`.
- Published preview: repo `hanyhamdy802-cmyk/locker-run-neon-preview`, Pages from `main`. Pushing to `main`
  deploys the preview site. Do not push there unless main says the build is approved.
- The real game (`locker-run`) is never touched from here.

## THE COMPOSER RULE (this cost a wrong statement to the owner)

Every frame sent to anyone - clip, still, proof - must be rendered by the game's own composer.

`window.__g.render()` is `renderer.render(scene, camera)`: it skips `renderSilhouetteMask()`, the outline pass,
the bloom, the grade and the output pass. A frame made that way has no rim, no bloom and no grade, and is NOT a
proof of the game. It was sent once and read as "the player has no rim"; the build was fine.

To capture a true frame: load the page WITHOUT `?test=1` so the real loop runs, click `#go`, wait, screenshot.
The loop calls `renderSilhouetteMask()` then `composer.render()`; check `window.__composerFrames` equals
`window.__loopFrames`.

## Rim material finding (do not re-litigate)

The rim primitive inside `public/models/player.glb` is a `MeshBasicMaterial` with colour `#ff3b30`. A basic
material has no emissive channel and no emissive intensity, so an emissive strength authored in the character
file cannot survive that import: it renders as flat unlit red. If a newer export keeps the rim as an emissive
primitive with a strength, the import must convert it to a standard material carrying that emissive value, or the
strength is silently dropped.

The build stays on `public/models/player.glb` (4,246,164 bytes, md5 859fb6fd25d234ec8f199c8222df6d8f), the
approved export, until main says the character agent's file is finished and audited. Do not import an unfinished
character into the game the owner is playing.

The visible rim in play comes from the outline pass (mask + composite), not from the model material.

## Queue, in main's order, with the reason for each

1. **L5 player contrast.** On L5 at 69 m and 169 m the body goes to zero against the level and only a thin red
   outline survives. The rim must hold a MINIMUM CONTRAST against the local background, not a fixed emissive
   value: find the darkest road value behind him and put the rim a measurable step above it. Prove on L5 at
   69 m and 169 m with pixel values, then check the other five. Reason: a dead-looking player on the level he is
   playing tonight.
2. **L6 road readability.** At 72.5 m/s the deck renders black with no lane definition, so every obstacle is
   inside the reaction window by default. The deck STAYS matte black: the road is read by its neon edges and lane
   definition, not by lighting the surface. The edge lines and lane marks must hold brightness and bloom at L6's
   speed and distance. Same fix as the edge-line falloff, tested at L6 instead of L1.
3. **The jump-for-a-hole trap.** L3 at s=2475: a hole in lane 1, then 18 m later a bar across all three lanes
   (0.42 s at 43 m/s). The jump arc is 0.76 s and the bar's band is 1.35-1.70 m, so the jump the hole invites
   kills you; the only safe line contradicts what L1/L2 taught. Fix the SHAPE: after a hole, no bar inside the
   jump arc's window. Do not fix it by making the bar taller or the jump longer.
4. **Resume "كمّل · L6"** opens at 12028 m on a death summary with no gameplay. Playing L6 from the level button
   works, so it is the resume path only. Check resume on all six.
5. **Floating feet + glow pool.** L1 at 41 m: his feet sit above the road with a dark void under him, and there is
   still a red glow pool on the road under and behind him in L1 and L5. The owner said twice (01:12, 01:14) that
   he does not want light under his feet. Kill the pool, close the gap.
6. **Landscape.** Rotating the phone collapses the game to a 232 px strip with 341 px black bars, speed streaks
   paint over the bars, and the level select is cut off with no scroll. Lock to portrait (he plays portrait).
   Must land before anything goes live.
7. **Menu level buttons** are 39x33 px on the bottom edge. Make them thumb-size and lift them off the edge.
8. **600 m pickup measurement.** Blocked: generated pickups do not survive a reposition of the run (the chunk
   rebuild does not reproduce the same pickup at the same distance). Place one of each kind at exactly 600 m with
   `window.__makePU(kind)` and project its own bounding sphere. Report radius in CSS px at dpr 2, plus a pixel
   count of the pickup's own colour. A crop of road and traffic is not a measurement.
9. **Frame-level black-and-neon pass** - main 02:44 REORDERED THIS: it comes AFTER 1-6, not alongside. Reason in his
   words: the owner is playing tonight, so a dead player, a sliding run and an unreadable road outrank a sky he has
   already been told about. (Earlier instruction had it alongside; the later one wins.): sky black, no stars, no light beams;
   road matte black; sidewalk matte black; lamps and their halos below the player in brightness; the edge lines
   get a graduated bloom, brightest at the line, dying into the black, held along the whole visible length.
   Buildings' own traced neon is another agent's job, integrated here when approved.
10. **Retune + multi-rhythm requirement - HELD.** Do not touch the difficulty curve until main forwards the
    reviewer's per-level pass windows and death clusters. Requirement when it lands: every band clearable across a
    RANGE of lane timings, no choke point that forces one exact reaction time, no stretch where the only way
    through is a specific number of lane-change frames.

## Proof method for the lighting / contrast work

Measure on a composer frame, never by eye:
- mean luminance of sky, road and sidewalk as three separate numbers;
- the brightest pixel in the frame, and whether it is a lamp or the player's rim (today a lamp/edge light wins);
- the edge line sampled at five points along the visible road, showing a real falloff at each and no fade-out at
  the near end.

Baseline measured on the current build (composer frame, `artifacts/trueframe-1.png`, 780x1688 device px):

| region | mean luminance | peak |
|---|---|---|
| sky (upper band) | 0.251 | 0.696 |
| road deck (left half) | 0.064 | 0.105 |
| sidewalk | 0.141 | 0.752 |
| player red rim | - | 0.217 |

In one line: the sidewalk edge light is 3.5x the deck and 3.5x the player's rim. That is the inversion to fix.


## Added 02:43 - three specs that must survive this run

### Animation: two cycles blended by speed, not one cycle scaled (owner's own finding)
He will not accept one movement played faster: a jog and a sprint are different SHAPES. The sprint leans forward,
stride longer, knee higher, arms closed and driving.
- below a low threshold: the ordinary run cycle, rate scaled by GROUND SPEED so there is no foot slide
- above it: the sprint cycle, likewise scaled
- between them: a cross-fade across a BAND of speed, not a switch at one value; band wide enough that he passes
  through it over about a second of play, so it cannot pop
- arms ride the same clock as the legs
- THE DRIVER IS ONE CONTINUOUS FUNCTION OF GROUND SPEED WITH NO STEP IN IT, and it must be right on the RAMP, not
  only at top speed: he watches the first ten seconds, where the legs must speed up continuously from the first
  frame. Legs that sit on the jog rate until a threshold and then jump to the sprint are exactly the defect he is
  describing. Blend band wide enough to pass through in about a second of play.
- test on the ramp: from a standing start, foot must not slide at any point during the acceleration
Build the blend HOOK now and leave it. Do not build the blend against the current single-cycle export; the
character agent is authoring both cycles on the same rig with the same contact convention.
Tests that need no opinion: (1) mark where the planted foot touches the deck and check it does not travel with the
road between frames - if it slides, the rate is wrong; (2) stride length stays physically the same at every speed.

### Generator rule: no bar inside the jump arc after a jump-required obstacle
Sweep found 19 trap sites: L1 s=501; L2 s=2271; L3 s=3021, 3869; L4 s=6105, 6406, 6514 and five more in the same
pattern; L5 s=9063, 9141, 9306 and one more; L6 s=12622, 13454, 13701. Worst is L6 s=13454: a wall needing 1.70 m
of clearance, then a full-width bar 32 m later (0.44 s at 73 m/s) that kills above 1.35 m - the two clearances are
35 cm apart.
Fix as a RULE in the generator, never as 19 hand-edits (they get undone the next time the layout regenerates and
nobody notices until he hits one): after any obstacle that must be jumped, no bar inside the window where the jump
arc is above the bar's kill band. Prove by re-running the same sweep on the rebuilt levels and showing the count at
zero. KNOWN UNKNOWN (do not invent a number): how many of the 19 a player is FORCED into rather than choosing to jump - the
sweep did not record escape lanes per case, and two attempts to split them contradicted each other and were retracted.
The rule fixes all 19 either way; the split only changes how loudly it is reported.
Known clean: slide-then-jump is zero on every level; no gate where every answer leads to death at the next.
The lane-closed shape costs hearts but does not end runs - watch it as the generator changes, it is not a blocker.

### Rim material spec (for when the new character file lands)
Material `NeonTrim`: base colour 0.85 / 0.06 / 0.04, emissive colour 1.0 / 0.10 / 0.07, emissive strength 1.2
carried on `KHR_materials_emissive_strength`. It is a standard metallic-roughness material in the file, NOT basic.
Garment tiers: the same colours at 0.42 / 0.32 / 0.22 (that is 0.35 / 0.27 / 0.18 of the rim), with a halo under
every line at 0.10. Cord tips: a separate white material at 0.55.
The import must land every one as a standard material with its emissive value and must READ the emissive strength
extension. Anything that maps to MeshBasicMaterial drops the strength silently and the rim renders flat red with no
bloom - that is the hole in the road chased all night.
FIRST action when the file arrives: dump NeonTrim's emissive colour and intensity at runtime and report the two
numbers. If they are not 1.0/0.10/0.07 at 1.2, the import is wrong and nothing else about the character matters yet.

## Owner's words (verbatim, they outrank taste)

- «ينفع تعملي اللعبه نيون كده» - make the game neon like this.
- «المباني عايزها بالتوهج ده - خطوط حادة واضحة بترسم بتفاصيل التصميم المعماري بتوهج» - buildings drawn with sharp
  clear neon lines carrying the architectural detail, with a glow.
- «هاله من الاضاءه الخفيفه المتوهجه المتدرجه علي كل جزء ف تفاصيل المباني المعماريه» - a halo of soft graduated
  glowing light on every part of those details.
- «خلي الرصيف اسود معتم» - make the sidewalk matte black.
- «مش تبقي هاله علي اللاعب، عايز لون اللاعب يدي لون تاني لما ياخذ باور وميكنش فيه هاله» - no aura on the player;
  his colour changes when he takes a power-up, and there is no halo.
- No skateboard: a real rigged humanoid, black body with a thin rim, nothing on the ground under him.
- Red is the player's rim colour and the ONLY lethal colour. Every other colour costs one of three hits.
- Obstacles must read as real cars (body, wheels, windscreens, tail lights, neon outline). No blocks, barrels or
  cones as obstacles.

## Rules that are easy to break

- **Lethality is decided at build time** and carried on the entity as `lethal`; the collision test reads only that
  flag. Every pass that places a car goes through `carAt(v, s, salt)` (one function, one red draw from a hash of
  the car's distance, so the track RNG stream keeps its one-draw-per-decision alignment). Any pass that converts a
  block into a pit/bar/elec/mover MUST clear `e.lethal`, or an invisible pit can kill. The two scripted opening
  cars (s=50, s=95) are pinned ordinary so no lethal car arrives inside the teaching window.
- **No aura, no pool of light under the player, no shadow under him.** Forced off every frame where possible.
- **Never claim a visual result without a capture**, and never with a frame that skipped the composer.
- **Never teleport the player when capturing a report frame** (harness aiming is fine, but say so).

## Harness traps (each of these produced a wrong result once)

1. A boost pickup collected during an approach sets `S.invul = .2` every frame, so the test subject is
   invulnerable. Clear `S.pu` and `S.boostT` every frame while proving contact.
2. Obstacles are culled and rebuilt as the run advances: a target recorded during a seek is often no longer the
   live entity. Choose the target from `g.entities()` after positioning, or steer into it during a natural run.
3. Setting `S.x` alone does nothing: `S.x` is recomputed each frame from `S.lane`. Set `S.lane`, `S.lx0`, `S.lt=9`.
4. `window.__g.render()` is not the game's render path (see the composer rule).

## Probe hooks in the bundle (test only)

`window.__coinGeo`, `window.__coinMat`, `window.__makePU`, `window.__puColors`, `window.__g` (scene, entities,
sample, advance, ensure, upd, startRun, camera, renderer, S), `window.__startLevel(n)`, `window.__outlineOn`.

## State of the magnet (built, corrected, not re-clipped)

A pulled coin leaves its place and travels to the player's chest (1.32 m up a 1.62 m rider) in 0.15-0.25 s, each
coin with its own duration, lateral bow and lift so a group fans, three shrinking beads three frames apart as a
trail, credited on arrival. A coin run into directly still credits instantly. Magnet: 8 s, 6 m box, works in a
jump and during a boost, pulls through obstacles (no occlusion test - a design question still open).

## Artifacts in this repo

`artifacts/` holds the proof frames: `trueframe-1.png` (composer frame, current look), `magnet-flight.mp4`
(15 fps, 6.7 s, 320x692 - made BEFORE the composer rule and before the flight correction, so it needs redoing),
`leth-red-L1..6.png` and `leth-plain-L1..6.png` (the six-and-six lethality proof), `banner-*.png` (splash timing).
