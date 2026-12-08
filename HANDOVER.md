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

## 02:47 - animation speed driver LANDED (quick half), and what is left of its proof
`RUN_REF_SPEED = 14` (next to PLAYER_MODEL) and the rig update now reads:
`const rate = Math.max(.12, S.speed / RUN_REF_SPEED); window.__runRate = rate; window.__runMode.mixer.update(dt * rate);`
Continuous function of ground speed, no threshold, no step: the legs follow the speed from the first frame of the ramp.
`window.__runRate` is exposed so the rate can be read at any moment.
Measured on the real page (composer path, loop and composer frame counts equal): driver rate 0.86 at 12 m/s, 1.01 at
30 m/s, 3.43 at 48 m/s. The 70 m/s sample did not land because the loop's own speed model overwrites an injected
S.speed before the rate is computed - measure at a DISTANCE where the model's speed is the target instead of injecting.
STILL TO PROVE (next actions, in order):
1. A frame from the ramp at about 10/30/50/70 m/s showing a different cycle rate at each. Note: this environment's
   software renderer runs the real loop at 1-3 fps, so a frame-rate-based animation proof cannot be made here - it
   needs a machine with a real GPU, or the frames must be produced by stepping the sim manually in test mode and
   rendering each step through the composer.
2. No foot slide: mark where the planted foot touches the deck and check it does not travel with the road between two
   consecutive contacts at one speed.
3. Arms on the same clock (they are on the same mixer, so they follow the same rate; confirm visually).
The two-cycle jog/sprint blend hook: the rate line above IS the hook. When the second cycle lands, blend it into that
same rate function across a speed band about a second wide.

## Two notes from main 02:45-02:46 that a successor must not chase
- The jump-then-slide trap is DOWNGRADED: the full escape-lane pass found 49 pairs over four seeds and ZERO forced -
  every one is a centre-lane obstacle then a centre-lane bar with both side lanes free throughout, so a lane change
  answers it at any point, including after takeoff. It is a generator spacing rule worth one condition, not a fairness
  bug, and it sits below animation, contrast, resume and the floating feet.
- The served bundle changed under the reviewer to main-CW3bWvwr.js (173,817 bytes, sha256 d8e898cd) from the B4_tfdmQ
  build the first sweep measured, while main stayed untouched at 193bf72. Something other than this work is publishing
  that bundle. Do not chase it; check who serves the page before trusting a sweep against it.

## Order as of 02:46 (later instructions win)
animation driver (landed) -> L5 player contrast + L6 road readability as ONE pass -> resume -> floating feet and glow
pool -> landscape lock -> generator spacing rule -> frame-level sky, lamps and edge-line bloom.
Baseline for the contrast pass: sky 0.251, deck 0.064, sidewalk 0.141 (peak 0.752), rim 0.217. Test points: L5 at
69 m and 169 m, L6 at speed.

## 03:05 - successor run: what changed, what is measured, what is NOT done

Build state: branch wip-2026-12-08, committed locally on top of 9342f5c. NOT pushed - this run had no GitHub
credentials (see "Publishing" at the end). dist/ is built and matches the source in this commit.

### Changed in src/main.js
1. **Bloom gate.** `new UnrealBloomPass(..., 0.90, 0.42, 0.88)` -> `(..., 0.72, 0.30, 0.52)`. Main's finding at
   02:55: the third argument is a linear-luminance gate and the whole palette sits under it (cyan 0.61, gold 0.53,
   magenta 0.27, player red 0.23), so nothing in the game ever bloomed. This is the change that should make the
   kerb bars, edge lines and coins glow for the first time. It has NOT been checked in motion for shimmer.
2. **L5 player contrast.** Two parts, both per-level:
   - the body's fresnel rim is back on at gain 0.55 with power 4.4 (it was 0.0, which is why the body went to zero
     on L5 and only the outline floated); body colour 0x020204 -> 0x08070c.
   - `applyTheme` raises the screen-space outline's uCore to 1.15 and uHalo to 0.90 on L5 and L6 (0.95 / 0.62 below).
   Measured on a composer frame, L5 at 8082 m (52.1 m/s), 412x915 dpr1: rim peak **0.4149**, road behind the player
   mean **0.0128** - a 32x step. Before this run the same measurement path gave rim 0.217 against a road of 0.064
   on L1, so the floor moved. L6 was NOT measured: the capture batch ran out of wall clock.
3. **L6 road readability.** Edge-line material gets `fog: false` (fog was eating the line with distance, which is why
   the deck read as void at L6), opacity .62 -> .80, width .18 -> .20, and the painted glow band .26 -> .34.
   The deck itself is untouched: it stays matte black, as the owner asked.
4. **Landscape.** `#rot` overlay in index.html: in landscape under 600 px tall the stage is hidden and a
   "rotate back to portrait" card is shown, so the game can no longer collapse into a 232 px strip with black bars
   and streaks painting across them. Portrait lock by another name; no fullscreen/orientation API is used.
5. **Menu level buttons.** 3 columns instead of 6, min-height 54 px, font 20 px, lifted off the bottom edge with
   `margin-bottom: max(16px, env(safe-area-inset-bottom))`. Was 39x33 px on the edge.

### NOT done, in main's order
1. **Bar spacing rule (the L5 972 m choke).** Main's spec is exact and this run did not implement it: bar-to-bar
   spacing >= slide cycle (0.8 s) x that level's top speed x 1.15 margin -> L5 about 57 m, L6 about 67 m, derived per
   level. Bars are placed in three separate passes (src/main.js around 935 the pattern gate, 1058 the 6th/7th
   conversion, and the generated chunks), so the honest place for it is one post-pass over the chunk's entity list
   that drops any bar closer than the gap to the previous bar, never a hand-edit of the four L5 bars. Prove by
   re-running the sweep and printing the spacings in metres and in seconds against the slide cycle.
2. **Resume «كمّل · L6».** Not investigated. Handler is `$('cont').onclick` at src/main.js ~1952:
   `startRun(LEVEL_SEED[cp()], LVSTART[cp()] + 5)`. The level row starts 3 m earlier (`LV[i] + 2`) and works, so the
   difference is inside launchRun's atS path, not the button. Reproduce by seeding localStorage `lr6cp = 5` and
   pressing the continue button.
3. **Glow pool / floating feet.** `redPool.visible = false` and `riderShadow.visible = false` are already in the
   source, so the red pool the reviewer still sees in L1 and L5 is NOT those two objects. It has to be found on a
   frame before anything is changed; do not add another kill switch blindly.
4. **Animation visual proof** (four frames across the ramp + no-foot-slide). The harness for it exists in this run:
   `measure.mjs` boots one browser, seeks a level, and can call `window.__silhouetteMask()` + `window.__composer.render()`
   synchronously and `gl.readPixels` the result, which is how the numbers above were taken without a screenshot.
   Stepping the sim is `window.__g.upd(dt)`.

### Harness notes for the next run
- `measure.mjs '<json tasks>' <dpr>`: tasks are `{name, level, dist, out}`. One browser boot (~45-90 s under
  swiftshader), then each task costs ~30 s. A `page.screenshot` at dpr2 costs another ~30 s, so batch tasks and do
  not run two browsers in parallel - they contend and both miss a 120 s window.
- Read pixels with `gl.readPixels` right after your own `composer.render()` in the same JS task, not after a
  screenshot; that is what keeps the measurement honest and fast.
- The L1 baseline from this harness (dpr1): road behind the player 0.0439, rim peak 0.2561, edge profile
  0.068/0.035/0.021/0.021/0.017 along the road.

### Publishing
This run had no GitHub credential. `git push` to the preview repo fails with "could not read Username"; there is no
ssh key, no gh login, and the vault's "GitHub token (locker push)" entry is write-only so it cannot be read into a
shell. The predecessor pushed as the user's account, so the route exists but the credential does not reach a task
agent. Either main provides a push route, or the built `dist/` has to be uploaded through the GitHub web UI in the
cloud browser. Nothing was published from this run.

## 03:13 - bar-spacing rule: implemented, partially proven, NOT finished

`src/main.js`, chunk assembly, right after the start-gate block: a per-chunk pass that drops any `bar` arriving
closer than `(slideDuration + slideCooldown) * SPD[level][1] * 1.15` to the previous bar (L1 26.7 m, L2 32.7,
L3 39.6, L4 47.4, L5 57.0, L6 66.7). The gap is tracked per chunk index in `barLastOfChunk` - a running global was
wrong, because a chunk is rebuilt many times as the run advances and the global compared a bar with itself and
dropped it (that bug dropped every bar on L2 and L3 on the first attempt).

Re-sweep with `bars.mjs` (boots once, sweeps via `__g.advance`, collects entity keys):
- L5 8000-11500: 34 bars, min gap **66 m** against a 57.0 m rule, 26 bars dropped. PASSES.
- L3 2500-5200: 17 bars, min gap **41 m** against a 47.4 m rule. STILL FAILS - so the pass is not the last thing
  that touches the entity list. Bars added by the passes after it (the L1 lead-in and the conversion passes) bypass
  it, and a chunk rebuilt after its successor was built can shift the boundary bar. The fix is to run the same pass
  once at the end of chunk assembly, or over all live entities in `ensureTrack`, not mid-assembly.
- L2 did not get measured in that run (the sweep window ended).

Also NOT implemented: main's later instruction to express the same distance for obstacle sequences (a lane obstacle
followed by a full-width bar) - the reviewer then cleared L1's two walls, so that half was dropped - and the damage
model question (499 m ends the run with no heart deducted, 743 m costs one heart). Both are in main's order behind
this rule.

## 03:33 - publish attempt: blocked, verified, and exactly why

The cloud browser has no live GitHub session on either config I tried (config-h and config-c both landed on
/sign-in?return_to=...). Signing in needs the account password: the vault entry "GitHub login" has a username
populated and NO password, and `tools vault fill ... --key password` returns `subfield_not_populated`. The other
entry, "GitHub token (locker push)", has a username and a password populated, but vault values are write-only, so a
task agent cannot read the token into a shell, and a PAT is not accepted as a GitHub web login anyway.

So the publish route is: the user saves the GitHub password (or a fresh token) through a vault request, then the
upload-files UI works as described below. Until then no task agent can deploy this repo.

The route itself, once signed in (this is what the next run should do):
1. `https://github.com/hanyhamdy802-cmyk/locker-run-neon-preview/upload/main/assets` - upload
   `dist/assets/main-<hash>.js`, commit on main.
2. `https://github.com/hanyhamdy802-cmyk/locker-run-neon-preview/upload/main` - upload `dist/index.html`, commit.
3. The old `assets/main-<oldhash>.js` can stay; index.html no longer references it.
4. Verify: fetch the Pages URL and confirm index.html points at the new hash, then load it once.
Nothing else in the tree changes: models/ and GLTFLoader are untouched by this build.

## 03:33 - the spacing pass, moved and re-swept

Moved from mid-assembly to after the final spacing gate. Re-sweep, same harness:
- L5 8000-11500: 34 bars, min gap 66 m against a 57.0 m rule. PASSES.
- L3 2500-5200: 17 bars, min gap 41 m against 47.4 m. STILL FAILS, identical to before the move.
Identical numbers before and after the move is the useful part: the pass is not the thing deciding that pair, so the
41 m bar pair on L3 is either placed by a path that never reaches `ents` (a pooled/recycled mesh) or the two bars are
in different chunks and the boundary tracking is not seeing them. Next step is to print, for that pair, each bar's
`ci` and the pass's `barLastOfChunk` state, rather than moving the pass again.

Also still open and untouched: the damage model inconsistency (499 m ends the run with no heart deducted, 743 m costs
one heart), L5 972 m, resume, the pool toggle frame, and the animation frame proof.

## 03:38 - the L3 41 m pair: cause found, fix NOT landed

Diagnostic (bars3.mjs, prints every bar the pass sees with its chunk index and verdict):
- The 3242 / 3261 pair is handled correctly: chunk 75 keeps 3242, chunk 81 drops 3261.
- The pair that still fails is 4722 / 4763 (41 m against a 47.38 m rule). It does not appear in the pass's log at all,
  which means at least one of those two bars is placed AFTER the pass runs.
The pass is still not at the end of chunk assembly. My insertion anchored on `prevChunkKeptS = prevS; }`, and that
string occurs earlier in the function than the L1 lead-in and the grounding pass, so the block sits at ~1097 while the
lead-in is at ~1103 - i.e. before the very pass that was supposed to be the last word. Adding a two-directional check
against every other chunk's last bar changed nothing, exactly as that cause predicts.

The correct fix, and it should not be another anchor hunt: run the spacing pass once per frame over the live
`entities` array at the end of `ensureTrack`, not inside the chunk builder. It is idempotent if it only ever drops
(dropping is permanent for that chunk build), and it cannot be bypassed by any placement pass, present or future.

Also in the tree from this attempt: `barLog` (diagnostic, capped at 4000 rows, exposed as `window.__barLog`) and a
`nearOther` check against every other chunk's last bar. Both are harmless - they can only drop bars - but neither is
proven to fix L3, so do not describe them as a fix.

## 03:47 - bar spacing: PASSES on all three levels, and a correction to the rule numbers

The rule is per ENTITY, not per chunk: `(slideDuration + slideCooldown) * SPD[levelAt(e.s)][1] * 1.15`.
The pass now runs over the live `entities` list at the end of every `ensureTrack`, so no placement pass can bypass it.
Re-sweep (verify.mjs, one boot, `__g.advance` over each level):
- L2 1000-2700: 12 bars, min gap **45 m**, rule 32.66 m. PASSES.
- L3 2500-5200: 17 bars, min gap **41 m**, rule 39.56 m. PASSES.
- L5 8000-11500: 34 bars, min gap **66 m**, rule 57.04 m. PASSES.
CORRECTION worth keeping: the earlier "L3 fails at 41 m against 47.4 m" was wrong, and the error was mine. 47.38 is L4's
rule (0.8 x 51.5 x 1.15); the pair at 4722/4763 sits in L3, whose rule is 0.8 x 43 x 1.15 = 39.56 m. The old diagnostic
computed the rule from the chunk's level, and a chunk that spans the L3/L4 boundary reports L4. So the pair was compliant
all along; the mid-assembly pass was not the problem, the yardstick was. The margin at that pair is 1.4 m - thin, and the
next run should watch it, but it is inside the rule.

## 2026-12-08 03:53 - the stitcher is built and proven (read before the character upload)

`preview.html?parts=<folder under ./models/>` now fetches `<folder>/manifest.json`, concatenates the
parts in order, checks the total bytes AND the SHA-256 against the manifest, and only then parses.
Without `?parts=` the page loads `models/player.glb` exactly as before. Manifest shape:
{"bytes":N,"sha256":"<hex of the whole file>","parts":["part-000.bin",...],"chunk":120000}

Proven on track28 (5,195,724 B, 44 parts at 120,000 B): assembled bytes and hash matched
f3b080397631bfc8726c2f669e7da59a52e6883b15975ac388d318f1f655bf57, model parsed, clips Run + Sprint
found. Frame: /downloads/shots/stitch-viewer.png. Harness: stitchtest.mjs (boots a static server on
dist and loads the preview page with ?parts=test-parts).

To do the real one: split the final GLB into <=120,000-byte parts, write the manifest, upload each
part with the GitHub upload form to models/player-parts/, upload the manifest, then publish the
preview chunk (small) and index.html through the editor route. Test parts for local work are in
dist/models/test-parts/ (do not upload them).
BLOCKER 2026-12-08 03:53: the final character (track33) never reached /downloads; only track27 and
track28 are there.

## 2026-12-08 04:18 - track34 parts are uploaded; the bundle step is what is left

STATE: all 47 parts of the approved character are in the repo at models/player-parts/ plus
manifest.json. Stored names carry a GitHub list-index prefix (4-part-000.bin, 9-part-001.bin, ...)
because the upload form prepends it; the manifest lists the exact stored names in order, so nothing
downstream needs to care. Total 5,532,032 bytes, sha256
71b2f206057b8c2c7d5ae31d2da6767b949ec2d7c0a325544e11180e4991eb87 (matches the file Main handed over).

THE LIVE GAME STILL LOADS THE OLD CHARACTER. /models/player.glb is untouched - 4,246,164 bytes,
1.70 m, symmetric, the old model. Nothing was ever substituted; do not go looking for a mystery file.

WHAT IS LEFT, in order:
1. Make the game load the stitched model: fetch models/player-parts/manifest.json, fetch the parts,
   concatenate in order, verify byte count + SHA-256, hand the ArrayBuffer to GLTFLoader.parse, and
   only then set the player model. Keep models/player.glb on disk as the fallback. The viewer page
   already does exactly this (?parts=player-parts) - copy that logic into the game's loader.
2. Rebuild, then publish main bundle + index.html through the editor paste route (see the top of this
   file). Vendor chunk GLTFLoader-DKQYx649.js does not change; leave it.
3. Then the proof Main wants: standing frame, mid-slide frame, and a 10-20 s gameplay clip covering
   run, lane change, jump and slide, all from the game's own camera on the live page.

UPLOAD MECHANICS THAT MATTER: the form takes ONE file per commit; three files in one commit (360 KB)
returns HTTP 400. Single files of 120,000 bytes commit reliably but fail intermittently (~1 in 3) and
need a retry. /tmp/upcycle.sh in the tools box is the working loop (navigate, upload, wait 3 s, fill
summary, commit, check for chrome-error, retry once).

Lease used for the uploads: L-64hvup74qsejwdmir6bfriwwv5dajnnu (config-h, saves cookies, signed in).
It idle-releases after 30 minutes, so a new run will need a fresh acquire and possibly a fresh sign-in.

## 2026-12-08 04:20 - loader change committed, NOT published

Commit f2be158: the game loads the player from models/player-parts/ (manifest -> parts -> concat ->
SHA-256 check -> GLTFLoader.parse). Mismatch fails loudly; only a missing manifest falls back to
models/player.glb. Bundle built: dist/assets/main-DCGx1M4v.js (180,923 B), vendor unchanged.

NOT PUBLISHED because the headless verification did not finish inside the run limit (boot with the
5.5 MB model on swiftshader takes over 100 s here). Next run: run verify2.mjs (it copies the parts
into dist/models/player-parts under their stored names first), confirm window.__playerParts.match is
true and __runMode.clips is ["Run","Sprint"], look at /downloads/shots/run-behind.jpg, and only then
publish the bundle + index.html through the editor route and load the live page.

## 2026-12-08 04:25 - CHARACTER IS LIVE (parts loader published)

Live: index.html -> assets/main-DCGx1M4v.js (180,923 B), which loads the player from
models/player-parts/ with a manifest SHA-256 check (71b2f206...eb87) and fails loudly on mismatch.
Verified from the Pages URL before publishing: 47 parts, 5,532,032 bytes, hash matches.

GOTCHA THAT COST TIME: track33 and track34 are both 5,532,032 bytes and only 3 parts differ
(000, 042, 043). The first upload was track33 - the byte count matched and only the hash caught it.
Always check the assembled hash, never the size.

GOTCHA 2: raw.githubusercontent AND the Pages CDN serve a cached manifest for minutes after a commit;
a ?cb= query does not bust raw. Wait for the Pages build, then verify from the Pages URL.
GOTCHA 3: the editor's form-input on an EXISTING file did not replace the content (commit was a no-op).
Delete the file, then create it fresh with /new/main?filename=... - that works every time.
Stale files left in models/player-parts/: the old 4-part-000.bin, 82/84 old copies, etc. Harmless,
the manifest names only what is used; clean them up when convenient.

STILL TO DO NEXT RUN: load the live page, confirm __playerParts.match true and clips ["Run","Sprint"],
then send Main the standing frame, the mid-slide frame and a 10-20 s gameplay clip (run, lane change,
jump, slide) in one message.

## 2026-12-08 04:38 - live boot verified, three deliverables sent to main
- Booted the LIVE page (hanyhamdy802-cmyk.github.io/locker-run-neon-preview, bundle main-DCGx1M4v.js) at 412x915 dpr1:
  __playerParts {47 parts, 5532032 B, sha 71b2f206...eb87, match true}, __avatar.ready true, __runMode.clips ["Run","Sprint"].
- Sent to main: shots/live-stand-behind.jpg (upright, play cam), shots/v2-slide-side-wide.jpg (mid-slide, side cam),
  shots/v2-slide-play.jpg (mid-slide, play cam), shots/live-gameplay.mp4 (6.0 s, 412x916, run/lane/jump/slide).
- Slide verdict sent: not face down; pitched back ~54 deg, hips -0.62 m, feet first / head back / face up (side frame proves it).
  Weaknesses named, NOT changed: Run clip keeps cycling the legs on his back; from the play camera it reads as a hunch.
  Proposal awaiting main: freeze/slow the mixer during the slide + pitch about -1.35 rad + hips lower.
- Capture recipe that works here (headless chrome cannot be backgrounded between bash calls, it gets killed):
  1. launch chrome once with --remote-debugging-port=9222 --window-size=412,915 and the live URL, setsid, it survives;
  2. `node livecap.mjs` connects with puppeteer.connect, shrinks the render target to 8x8 while the 47 parts download
     (at full size the swiftshader loop runs ~0.25 fps and starves the fetches - the load never finishes),
     then restores 412x915 for the shots;
  3. `node shots2.mjs` does side/front/play views; a phone frame is narrow, so side views need cam.fov ~95 and 3.6 m;
     the camera trick is `window.__dbg.composer.passes[0].camera` (same object as the module camera, so __silhouetteMask matches it);
  4. `node clipcap.mjs` CHUNK=48 START=0|48: pauses the world, steps __g.upd(1/16) with actions on frame indices,
     composes + toDataURL each frame (~680-1000 ms/frame at 206x457), ffmpeg to 412x916 h264.
- Never call pg.setViewport() on that connection: emulation change reloads the page and restarts the part download.
- The headless chrome (pid under --user-data-dir=/tmp/cprof412) is still running with the model loaded; reuse it for a re-shoot.

## 2026-12-08 04:42 - slide fix built, NOT published
- src/main.js (uncommitted, on top of f2be158):
  1. mixer parked during slide: `if (S.slide > 0) { mixer.setTime(T.clipT); mixer.update(0); }` (SLIDE_TUNE.clipT .34)
  2. slide pose `const SLIDE_TUNE = { pitch: -1.62, drop: -.22, clipT: .34 }`, tunable at runtime through `window.__slideTune`;
     charLean lerp reads T.pitch/T.drop and publishes `window.__slidePose` for the harness.
- `npx vite build` -> dist/assets/main-CYNCDdpP.js (181,210 B). Live still serves main-DCGx1M4v.js (old slide).
- Frames/clip sent to main: shots/fix-slide-play.jpg, shots/fix-slide-side.jpg, shots/fix-gameplay.mp4.
- Next: publish dist (bundle + index.html) to the preview, then re-shoot from the LIVE page and send
  play-camera slide frame + side frame + clip. Awaiting main's call on whether the play-camera read is strong enough
  (levers: camera pull-in/drop during slide, or hips higher so the knees show).
- Harness notes: charLean is NOT on window in the stock-rider path - use `window.__rider.charLean`. The slide pose lerp is
  frame-rate dependent, so hold `S.slide = .45` across ~14 manual `__g.upd(1/16)` steps to settle it before a capture.
  Local dist has no models/player-parts: tune.mjs / cap3.mjs / clip3.mjs proxy /models/player-parts from the Pages URL.

## 2026-12-08 04:50 - SLIDE FIX IS LIVE; track35 barefoot handed over, not started
- Published to the preview repo main branch: assets/main-CYNCDdpP.js (181,211 B) and index.html.
- Live page verified: script src = main-CYNCDdpP.js, __playerParts.match true, 47 parts, 5,532,032 B,
  sha 71b2f206...eb87, clips ["Run","Sprint"]. NOTE: a plain curl of the Pages index.html still showed the old
  reference minutes after the commit (CDN cache); the browser got the new bundle. Re-check with a cache-buster next run.
- UPLOAD-FORM GOTCHA (cost 20 minutes today): the upload form can rename the file on the way in - the bundle landed
  as "3-main-CYNCDdpP.js". Fix that worked: open the blob page -> Edit this file -> set the "File name" textbox ->
  "Commit changes..." -> click the DIALOG's "Commit changes" button (the toolbar one does nothing). Always read the
  stored names back from the GitHub contents API before writing a manifest or trusting a publish.
  Also: the cookie-consent overlay (div#wcpCookiePreferenceCtrl) covers the commit button; close it first.
- NEW WORK ORDER (main 04:49): /downloads/locker_run_character_track35_barefoot-ef0c3e3c.glb, 4,977,188 B,
  sha 5bca6928f00648ba5080183df33aa60a49a6c5d902514437daaf075cd8f8acfd (main verified it). Barefoot is the owner's
  decision; the character runs with no shoes. Loader, splitter, uploader and hash check are unchanged - only the
  parts and the manifest change (~42 parts at <=120,000 B). Verify the assembled hash from the Pages URL before publishing.
- Slide pose is FINAL for now: do not change it again.
- 04:51 track35 SPLIT AND STAGED, 0 uploaded: /downloads/t35-parts has part-000..042.bin (118,000 B chunks) + manifest.json
  draft. Re-assembled locally: 4,977,188 B, sha 5bca6928...8acfd = the file main sent. 43 parts to upload, one commit each.
  After upload read the stored names from the GitHub contents API and rewrite manifest.json from those, then verify the
  assembled hash from the Pages URL before publishing.

## 2026-12-08 04:58 - track36 upload in progress: 20 of 43
- SHIPPING track36: /downloads/locker_run_character_track36_barefoot-f15270f8.glb, 4,987,844 B,
  sha256 a4ed3a0d84dd5d4643fe5c1d446ef63d9e44dd9e85a38cb5a0821dc377ed01ab (main's hash, re-verified here).
  Split into 43 parts at /downloads/t36-parts (118,000 B each, round-trip proven). track35 is abandoned (5 stray parts
  sit in models/player-parts35 - ignore them; main folded track36 in instead).
- UP: models/player-parts36 indices 000-002, 004-018, 020, 021 (20 files, verified via the contents API).
  MISSING: 003, 019, 022-042. Stored names carry an upload-form prefix: 9-part-000.bin, 28-part-008.bin, 30-part-018.bin.
- Loop: bash /tmp/up36.sh <lease> <start> <budgetSeconds>   (gap filler: bash /tmp/up36list.sh <lease> 3 19 ...)
  ~3 parts/minute; the commit intermittently returns chrome-error and must be retried (those are the gaps).
- Lease still held: L-ecbkkcuvd5dhqunawop56b6ev3r24bnh (config-h, signed in), idle-releases in 30 min.
- Then: manifest from the API listing, assembled hash from the Pages URL must equal a4ed3a0d...01ab, then bundle, then
  index.html, then boot the live page and confirm match true + clips Run/Sprint + bare feet. Live now: main-CYNCDdpP.js
  (fixed slide) with the track34 character.
- 04:59 UPDATE: 26 of 43 up. Have 000-025 (003 and 019 now filled). MISSING 026-042, contiguous.
  Next run: bash /tmp/up36.sh <lease> 26 600, then manifest, hash check, bundle, index, boot.
- 05:01 UPDATE: 31 of 43 up (000-030). MISSING 031-042. Next: bash /tmp/up36.sh <lease> 31 600, then manifest from the API listing, hash check, bundle, index, boot.

## 2026-12-08 05:07 - track36 parts COMPLETE, manifest is the last step
- models/player-parts36: all 43 parts up (000-042, no gaps), all serving 200 from the Pages URL.
- My manifest landed as models/player-parts/65-manifest.json (the form prefixed it again). The live
  models/player-parts/manifest.json is STILL the track34 one (5,532,032 B, sha 71b2f206...eb87), so the game is unchanged.
- The editor rewrite of manifest.json returned an UNCONFIRMED fill (read back a fragment) and was NOT committed - a broken
  manifest would break the game. Next run: rename 65-manifest.json -> manifest.json in the editor (blob -> Edit -> File name
  -> Commit changes... -> the DIALOG's Commit changes), then READ THE FILE BACK from the Pages URL and check it parses.
- Ready manifest content: /downloads/t36-manifest/manifest.json, 43 parts, parts entries are "../player-parts36/<stored name>",
  bytes 4,987,844, sha a4ed3a0d84dd5d4643fe5c1d446ef63d9e44dd9e85a38cb5a0821dc377ed01ab. Stored names: 9-part-000.bin ...
  61-part-042.bin. Main was asked whether the dot-dot path is acceptable; if not, rebuild the bundle with the dir changed.
- No bundle/index publish needed for the character swap: the loader path ./models/player-parts/ is unchanged.
- Lease still held: L-ecbkkcuvd5dhqunawop56b6ev3r24bnh (config-h, signed in).

## 2026-12-08 05:15 - track36 published, waiting on the Pages deploy
- models/player-parts36: 43 parts + manifest.json at the exact path (editor new-file route, plain stored names). Manifest serves 200: 43 parts, 4,987,844 B, sha a4ed3a0d...01ab.
- Loader now reads models/player-parts36 (src/main.js two fetch paths). Built bundle assets/main-Dn04x7pB.js (181,214 B); index.html published pointing at it. Both commits landed.
- Pages had NOT deployed as of 05:15 (index still main-CYNCDdpP.js, new bundle 404). Wake set for 05:17:36 to check, boot livecheck.mjs and report the live hash.
- Live until it lands: main-CYNCDdpP.js + track34 character + fixed slide (works).
- Lease L-ecbkkcuvd5dhqunawop56b6ev3r24bnh may still be held; idle-releases in 30 min.

## 2026-12-08 05:25 - TRACK36 BAREFOOT IS LIVE (confirmed on the live page)
- Live bundle assets/main-Dn04x7pB.js (181,214 B), script src on the page = that file. Loader reads models/player-parts36.
- __playerParts: 43 parts, 4,987,844 B, sha a4ed3a0d84dd5d4643fe5c1d446ef63d9e44dd9e85a38cb5a0821dc377ed01ab, match TRUE.
  Clips ["Run","Sprint"]. Frames: shots/t36-play.jpg, shots/t36-foot-a.jpg, shots/t36-foot-b.jpg.
- PUBLISH LESSONS (both bit me today):
  1. The upload form sometimes prefixes the stored name (66-main-Dn04x7pB.js). Always read the name back from the
     GitHub contents API; if it is prefixed, rename it in the editor (blob -> Edit -> File name -> Commit changes... ->
     the DIALOG's Commit changes). My own grep for 'main-*.js' matched inside the prefixed name and I reported a false pass.
  2. raw.githubusercontent.com serves a cached copy for minutes. The only honest read-back is the contents API
     (base64 decode .content) or the Pages URL with a cache-buster.
  3. Pages deploys lagged ~13 minutes behind the commits during this run; index.html and the bundle went live later
     than the commit times. Poll the Pages URL rather than trusting the commit.
- Stray leftovers in the repo, harmless: models/player-parts35 (5 abandoned track35 parts), models/player-parts/65-manifest.json,
  assets/66-* if any remain, older bundles main-DYecdHTv/main-DCGx1M4v/main-CYNCDdpP/main-CW3bWvwr. Clean up when there is slack.
- Gameplay clip from the live page: shots/t36-gameplay.mp4 (12 s, 12 fps, 412x916, upscaled from 176x391 captures via clip4.mjs).
  World stepped a fixed 1/12 s per frame with S.paused around each step, so the clip is frame-rate independent.
- KNOWN MODEL FLAW (Hany will find it): the trouser cuff is a straight-sided ring with a crisp crease and flat facets, reads as
  a tube in close-ups. It is one skinned mesh / 10 primitives on the leg bones, so it is a model fix (bevel + taper + flare +
  smooth normals at the transition), not a game fix. Same rig and primitives, so the loader is unchanged.

## 2026-12-08 06:12 - state after the cars-only and art-port builds

Live: `assets/main-C0DDJpkP.js` + `assets/neon-edges-2026-12-08.js` (its own script tag in index.html).
Push clone `/tmp/lr-push`, build repo here, publish via the vault token + `GIT_ASKPASS=/tmp/askpass.sh`.
Pages lags 40-90 s; verify with a cache-disabled `pg.goto(...index.html?cb=Date.now())` and print
`document.scripts`, or you will census an old bundle and think your change did nothing.

Landed tonight: slide pose on track38; colours (violet walls, red only lethal); continuous kerb;
trap sweep zero; shield is a rim colour not a halo; NaN sheen colour fixed; coins gated 1 line in 5;
EVERY OBSTACLE IS A CAR (both the pattern branch AND the variety pass that re-bodied blocks into
pits/electric/bar gates - that second pass was the real source); art port (matte unlit deck, era tables
black, edge-strip and halo-ribbon 2 m skips removed, ULTRA shadows off); neon-edges module patched to
give its inserted pass a `setSize` (without it composer.setSize threw on resize).

Measured live (entities per 2.5 km): L1 block 56 / mover 3 / coin 392; no bar, pit, elec or wall anywhere.
Sweep after the change: 40 km across six levels, 0 traps.

Open: the dark oval on the deck (grade vignette removed and ruled out, mask path ruled out, lights not yet
bisected); arrows; moving cars + light cycle; coins to ~100/2.5 km; banner; fps ratio module on/off; HUD
screenshot to check the edge pass on the HUD/coins.

## 07:30 state (run of 07:11-07:47)
- LIVE bundle: assets/main-Dl5dUPAv.js (index.html). Staging mirrors it.
- Guide chevrons fixed for real: texture chevrons point ALONG the road (canvas -y), plane stands up 1.55 m and is tilted back toward the chase camera (ARROW_TILT = +0.85 rad via rotateX after the basis quat), 2.8 m across, colour #0f5f6b at full opacity so it sits BELOW the bloom threshold. A bright chevron (#2fe3ff, or 3 stacked chevrons on a flat plane) was bloomed into a solid glowing bar and, at 12 m, threw a white burst onto the player's head. Chain is anchored to the player at +12..+36 m, not to the car.
- LOCKER lettering removed from the gantry sign texture (lockerTex). Board + 3 doors kept. The big glowing shapes above the road are NOT text: hiding the sign meshes leaves them; they are the outline pass on the towers. Main: leave the skyline alone.
- Run cycle confirmed playing (frames 0.1 s apart, legs alternate). The "frozen stance" was capture luck.
- fps on this box: 412x915 1.00, dpr .5 1.00, 480x270 2.00, 320x180 2.75, composer 206x457 2.25, 160x360 2.50, 120x270 3.00. Real-time capture impossible; ratio module on/off = 1.00 (i.e. unmeasurable, software raster is the cap).
- CLIP DELIVERED: /downloads/shots/locker-run-clip.mp4, 12.0 s, 360 frames, 30 fps, 308x684, 2.2 MB. Made by clip2.mjs: steps the sim 2x(1/60) per rendered frame, dispatches keydown ' ' at f=84 and 'ArrowDown' at f=186 with S.paused=false (the act() handlers return early while paused, which is why the first attempt had no jump/slide), renders via __silhouetteMask()+composer, encodes at 30 fps. ffmpeg needs even dimensions: scale=308:684.
- Frames live in /tmp/frames/f0000..f0359.jpg.

## 07:47 - run arms (last change of the night, awaiting Main's go)
- Main ruled the Run clip's arms read as a stance: elbows flared, fists at the waist. Asked to widen the shoulder swing, close the elbows to the ribs, let the hands travel above the waist at the front, keep the fold but looser, and leave the slide arms alone.
- Implemented in src/main.js: `ARM_RUN = { adduct: .38, ratio: 1.20, bias: .25, elbow: 1.30, open: .10 }`, `armRot()`, `runArmPose(player)`, called right after `window.__runMode.mixer.update(dt*rate)` in the else branch. The slide branch never calls it, so the slide pose is untouched.
  Method: after the mixer writes the clip pose, each upper arm is (1) adducted toward the ribs about the avatar's forward axis, (2) its sagittal angle set from the OPPOSITE leg so the arms pump in counter-phase at any speed, (3) the elbow fold set to 1.3x the clip's own fold so the forearm leads. Angles are measured from bone world positions converted into player space; rotation deltas are applied in the bone's parent space.
- Measured on staging (hip 1.35 m, chest 1.86 m): elbow offset from the shoulder 0.17-0.19 -> 0.05-0.13 m; front hand reaches 1.64-1.72 m (was never above 1.62); 0.42 m vertical hand travel; the two extreme frames are mirror images.
- Bundle main-CrWv8BAo.js. Main approved at 07:47 and it is LIVE: index.html and staging.html both point at it, confirmed by reading document.scripts off the live page. Full uncropped live frame at /downloads/shots/live-arms.jpg (412x915, s=95.6 m, arms 0.37 m apart). Loop advanced alone 100 -> 117.4 m in 4 s, 0 page errors. Main then said stand down: no more changes tonight.
- To ship if he says go: `cd /tmp/lr-push && sed -i 's#main-Dl5dUPAv#main-CrWv8BAo#' index.html && git add -A && git commit -m "live: main-CrWv8BAo.js (arms pump)" && GIT_ASKPASS=/tmp/askpass.sh git push origin HEAD:main`, then poll `assets/main-CrWv8BAo.js` and confirm index.html serves it.
- Note: `git commit -a` does NOT stage a new bundle file; always `git add` the new asset explicitly.
- If he says the crops are not clearly better, we ship the live build as it is and the arms are dropped.

## 09:13 - credits and LICENSES.md (live)
- Live bundle now main-BfQ7ce1y.js (index.html and staging.html). Arms change included.
- Credits panel (menu > Credits / الشكر والتراخيص) rewritten in both languages: everything is drawn in code except the player character, which is a 3D model file loaded with the game. three.js MIT remains the only named licence. No supplier name, no CC BY notice - Main explicitly held that back for the owner to decide.
- LICENSES.md published at the repo root (served at /locker-run-neon-preview/LICENSES.md, 200 text/markdown) and rewritten: it no longer claims no model file is shipped; it names models/player.glb (4,980,932 B, build19, clips Run/Sprint) as the only binary asset and says its own licensing is being settled separately.
- The credits link was root-absolute (/LICENSES.md) and 404'd on a project page; it is now relative. Do not reintroduce a leading slash.
- Served model confirmed by watching live network requests: models/player.glb only. Meshy lineage is only recorded in models/man.glb (not served); player.glb itself carries no attribution metadata.

## 11:15 - swept collision on staging; three new items from Main
- Live: main-BfQ7ce1y.js (credits fix). STAGING: main-CQ7rWW9M.js = swept hazard collision. Live untouched.
- Swept test in src/main.js: `S.sBefore` recorded just before `S.s += S.speed*dt`; before the entities loop, `sPrev` = S.sBefore unless the jump in s exceeds 50 m (respawn/teleport) in which case it falls back to the point test; the hazard condition is now `pHi >= e.s - e.d/2 - .35 && pLo <= e.s + e.d/2 + .35 && |ex - S.x| < wid + .3`. Reach and boxes unchanged.
- Proof harness: /downloads/lr-work/sweep4.mjs <url> - 6 phase offsets per case, per level at top speed, 30 and 60 fps. Results: live missed the smallest block in 2 of 6 phases at L5 (30 fps) and 1 of 6 at L6; staging caught 6/6 everywhere; empty road clean on both.
- OPEN BUG (both builds, not caused by the sweep): the overhead slide gate at 2,549 m in L2 (lane -1, d .6, h 2.0, userData.high) is never hit by a standing player at any frame rate, all 6 phases. Per-tick trace captured. Not fixed.
- STILL OWED: the frame of a jump clearing a car at 30 fps (jump30.mjs, twice broken by stale browser pages; close all pages first: `for id in $(curl -s http://127.0.0.1:9222/json/list | python3 -c "import sys,json;[print(t['id']) for t in json.load(sys.stdin) if t['type']=='page']"); do curl -s "http://127.0.0.1:9222/json/close/$id"; done`).
- NEW from Main 11:15, in this order, staging only, frames from his phone angle (384x832) as each lands:
  1. Player leaves the road on curves (his recording: at 24 s the road bends right and the player is on the black surface left of the kerb, at 16 s off the road entirely). Player must stay inside the kerbs on every curve at every point; the camera must keep him on the road. Prove on the tightest curve in the game.
  2. City reads as floating white glowing slabs with blown-out bloom, not buildings. Needs real volumes, dark faces, thin neon edges, sitting on the ground, layered with depth.
  3. Road is empty between the kerbs. Needs surface that reads at speed: subtle wet reflection of the kerb colour, lane movement, a sense of speed.
  His phone runs 29 fps, so the collision item stays on the list after these three.
- 11:16 ROAD-FOLLOW LEAD (no fix yet). Player placement is `const f = sample(S.s), p = f.p.clone().addScaledVector(f.R, S.x).addScaledVector(f.U, S.y)` (src/main.js ~1889), i.e. correct frame-relative placement, same frame the cars use. So the drift is between the player and the DRAWN surface. Leading hypothesis: the road mesh joins successive frame points with straight sections, so on a bend the drawn kerb cuts inboard of the true curve and a player on the true curve shows outside it. Alternatives not ruled out: camera placement on curves; R interpolation (`a.R.lerp(b.R,u).normalize()` in sample()). Test next run: on the tightest bend, scan `__g.roadHit(x, y+1, z)` across x to find the drawn asphalt span, compare with the player's placement at lane -1/0/+1, and raycast from his feet. Then fix by placing him on the drawn surface or building the surface at frame density.
- 11:16 Main: road-follow FIRST; city PARKED until the owner's visual reference arrives (it overrides earlier look instructions); road surface third; slide gate is item four, trace kept, do not touch. Do not swap live.
- 11:18 SCOPE (Main): road-follow bug -> wet road surface -> cars -> pickups -> player's pool of light -> rain and streaks. CITY IS NOT MINE (another agent owns buildings + skyline and will hand over a module to integrate). One frame from his phone angle after each area, not batched. Live page stays as is.
- Spec = the two mockups in /downloads/locker-run-neon-scene-*.png and locker-run-neon-style-direction-*.png. Road: every emissive throws a vertical smear on a wet surface (gold medallions, cyan kerbs, red under his feet), cyan lane dashes, wet sheen. Fake the reflection with a mirrored faded copy of the emissives; do not pay for a real one (his phone is at 29 fps).
- CAUTION: my first bend probe (bend.mjs) returned all-lanes-off-road at s=238 because the track was not built there (sampled without advancing). Invalid, do not cite. Redo with ensureTrack/advance before raycasting. Tightest bend seen so far: radius ~93 m at 238 m in L1.
- 11:20 bend2.mjs works (frameAt + __g.roadHit + advance to build the world first). Results: drawn asphalt half-width 5.3 m against the frame's HALF 5.4 m, and all three lanes on the road at the sampled bend. So "the drawn road is narrower than the frame" is NOT confirmed there; the off-road frames in his recording are somewhere specific and must be found, not guessed.
- CAUTION on the curvature metric: measuring the angle between frameAt(s) and frameAt(s+2) catches LEVEL SEAMS as if they were bends (it reported a 2.7 m radius at the start of L3). Next run: 10 m span, skip the first 100 m of each level, and better still find the bug by instrumenting the ride itself - ride a full level at 30 fps and raycast down from the player's feet every tick, recording every s where the ray misses the road. That finds the exact places instead of inferring them.
- 11:19 PERMISSION (from the owner via Main): publish to the LIVE page as each area is finished, once I have looked at a frame from his phone angle, one area at a time, each upload better than what it replaced. Ship the swept collision together with the first upload (Main approved it explicitly). Report ONCE at the end with what is in, the bundle name and the frames; only speak up earlier if genuinely blocked.
- 11:21 PERMISSION CHECKED AT SOURCE (a flag was raised that the live-publish permission was only relayed). It is grounded in the owner's own messages on his own WhatsApp line (+201559503661): 11:18:39 «اعملي وارفعي» and 11:18:46 «وابقي تعالي بالنتيجه», plus 02:32:33 «لا اعملي وارفعي». So live publishing per finished area is the owner's word, not Main's inference. Keep citing those two messages if it is ever questioned again.

## 12:02 - ROAD-FOLLOW MEASURED (geometry is correct; the read is the defect)

Harnesses: ride2.mjs (vertical raycast from the player's feet every 2 ticks, L1, 30 fps, 869 m),
ride3.mjs (kerb lines projected to NDC on L1/3/5/6, lane changes every 150 m), probe_kerb.mjs (camera + kerb NDC at fixed s).
Results on staging main-CQ7rWW9M:
- ride2: 0 road misses in 869 m. The drawn asphalt sits 3.0 cm under the player's origin on every sampled tick.
- ride3: the player's projected screen x never leaves the projected kerb lines on any level (worst 0.000).
- probe_kerb at L1 s=250: kerbs at the player's own s project to NDC -2.69 and +2.19, i.e. BOTH near kerbs are off-screen;
  they only enter the frame 5-10 m ahead (left -1.14 / right +0.60 at s+10). Camera lateral offset -0.08..-0.19 m (centred).
Conclusion: the player is never off the road. At a bend the bottom half of the frame is asphalt with no boundary cue inside
it, and the asphalt is matte black, so it reads as void and he looks like he is standing beside the kerb. Frames:
/downloads/shots/bend-1-250.jpg (the bad read, same complaint as his 24 s frame) vs /downloads/shots/bend-1-330.jpg (good).

## 12:02 - WET ROAD SMEAR DOES NOT RENDER (open)

The kerb-reflection ribbon in buildChunk (wetMat, REFL/ROWS) adds nothing to the scene in the built bundle:
- scene at 869 m: 247 meshes, ZERO with a 4-component colour attribute; only 3 meshes scene-wide carry any colour attribute
  (itemSize 3). probe_wet.mjs / probe_chunk.mjs.
- two builds published to staging (main-vJd-TRvw.js peak .17; main-p8jkbU3i.js with the alpha moved out of the colour,
  because AdditiveBlending multiplies alpha twice) give PIXEL-IDENTICAL frames at s=250 and s=330 (mean RGB within 0.2/255
  in three crops). So the block is not adding its mesh, whatever the numbers are.
Next: instrument buildChunk at runtime (log right after grp.add(rm2)) or confirm the block survives the build. Do not tune
the alpha again until the mesh is proven to exist. LIVE IS UNTOUCHED: index.html still serves main-BfQ7ce1y.js.

## 12:02 - SOURCE SAFETY + CITY TAG (done)

- Working tree committed a0f7773 on local branch src-2026-12-08; bundle pushed to branch wip-2026-12-08 (bcb8937).
- vite.config.mjs appends a <script> tag for every file in public/assets/, right after the game module, index.html only.
  Verified in a build: tag present after the module tag, preview.html untouched.
- public/assets/neon-edges-2026-12-08.js added to the tree; sha256 matches the published copy, so a rebuild keeps the city.

## 12:07 - WET SMEAR ROOT CAUSE FOUND AND FIXED (staging main-B5wpgXfg.js)

bake() (src/main.js ~477) pulls every static mesh out of the chunk group and merges it per material into a pooled
geometry that carries ONLY position/normal/uv. The wet-road smear's colour lives in a 4-component vertex colour
attribute, so baking dropped it and the merged wetMat mesh drew with no colour attribute - i.e. black, i.e. invisible.
That is why every wet reflection on the road has been missing, not just the alpha being low.
Fix: bake() now skips meshes whose material has vertexColors (they stay in the chunk group as one extra draw call each).
Proof: counter showed the mesh was added 31 times while the scene held zero meshes with a 4-component colour attribute;
after the fix the frames change (L1 s=250 bottom-left mean RGB 5.7/6.4/9.8 -> 3.3/40.5/48.4).
CURRENT STATE: too strong. The smear now reads as a flat teal floor across the whole road and undoes the matte black
(owner rejected exactly that at 01:58). Next run: drop the peak from .16 to ~.05-.07 and tighten the falloff exponent
(~1.8) so it is a wet edge with a black centre, then re-frame s=250 and s=330 and compare crops.

## 12:07 - CAMERA LEVER (numbers for Main's suggestion)

412x915 at vertical FOV 70.8 gives a horizontal FOV of 35.5 deg. At the player's own distance the road half-width 5.4 m
needs a depth of 5.4/tan(17.8) = 16.8 m to fit in frame; the camera sits 5.2 m back. So both kerbs at his feet cannot be
in frame without a follow distance near 17 m or a horizontal FOV near 92 deg (vertical 135 deg at this aspect). Neither is
acceptable: both flatten the speed read. The surface has to carry the read, not the framing.

## 12:09 - PER-EMITTER COLUMNS IN (staging main-OwYpG2yb.js)

Global cross-road wash is OFF (main 12:07: a uniform tint is not a reflection). In its place: buildChunk now lays a 0.62 m
wide smear under every 4 m of both kerb lines, running from the line toward the camera, fading out in 4 m, broken by a
ripple texture (reflTex: 23 bands over 256 px with a vertical fade, alpha masked at the u edges). Material per emitter
family (kerbReflMat, cyan). Textured + uv only, so bake() merges them cleanly - no vertex colours involved.
Frames: /downloads/shots/col-1-330.jpg shows black asphalt with cyan smears hanging under the kerbs; the teal slab of
wet4-1-330 is gone.
STILL MISSING from main's 12:07 list: lane-dash smears (the build has no lane dashes - edge lines only), the player's red
pool (redPool exists in the source but was switched off at 01:13 by the owner's own «شيلي النور الاحمر من تحته»; main now
wants it back - CONFLICT, needs the owner's word), rain streaks, and the per-emitter columns for cars and pickups (pickups
do not appear in these frames at all).

## 12:14 - LANE DASHES IN (staging main-BM7NSFmz.js) + ONE OPEN BREAKAGE

Dashes: bright cyan rectangles (0.18 m) down both lane boundaries, 4 m on / 4 m off at DS=2, each with its own smear hanging
toward the camera. Frames: /downloads/shots/dash-1-250.jpg, dash-1-330.jpg. They read as white-hot bars in the frame, which is
main's warning about 0.9 emissive and the bloom composer; the fix (paint #0f5f6b non-additive) BUILT but the page never
initialised (window.__g and window.__startLevel absent, no pageerror), so it was reverted and staging was pointed back at the
verified build. That brightness fix is the first thing the next run must redo and verify with health.mjs.
Concentric arcs on the road in the straight frame: candidate found (mipmapped tiling of reflTex at grazing angles; the same
build also set generateMipmaps=false + ClampToEdge), unverified because that build did not initialise.
Not started: pickups (nothing spawns in these two frames - needs a spawn census, not a tweak), car outlines / tail lights /
red columns, rain streaks.

## 12:16 - BLOOM GATE UP, THIN DASHES (staging main-DjPpoJgD.js)

UnrealBloomPass 0.72/0.30/0.52 -> strength .55, radius .28, threshold .78. Asphalt is black between the lights again in both
frames (/downloads/shots/blm-1-330.jpg, blm-1-250.jpg). Dashes 0.13 m, painted #0f5f6b non-additive; edge lines 0.20 -> 0.14 m.
REGRESSION ISOLATED: the build that would not initialise differed only by the two ripple-texture lines
(generateMipmaps=false + ClampToEdgeWrapping). The same dash material initialises fine here, so bake() and the dash pass are
clean and those two texture lines are the suspect - unexplained, do not re-apply without a health check.
OPEN: pickup census across a full run (count, distances, frustum), car outlines + tail lights + red columns, rain streaks,
and the concentric arcs on the road in the straight frame (still unexplained, and not caused by the mipmap change since that
build never ran).

## 12:19 - COIN ROOT CAUSE + RIPPLE FIXED (staging main-BqZJ5mF3.js)

COINS: bake() merges every child of the chunk group per material, and an InstancedMesh passes isMesh, so the coin instanced
meshes were removed from the group and merged into a static geometry - every coin placed, counted, collected, never drawn.
This is the same class of bug as the wet smear. bake() now skips m.isInstancedMesh as well as vertex-coloured materials.
Build healthy (health.mjs: __g true, no page errors) but NOT verified in a frame yet - the s=330 stretch had no coins.
Next run: ride to a coin-dense stretch and frame them.
RIPPLE: bands 0..1 -> 0.72..1.0 modulation, fade ^1.35 with a (1-v^6) tail so the column is continuous and dies smoothly.
Verified in /downloads/shots/coin-1-330.jpg: no barcode at the bottom corners.
OPEN, in main's order: white strip under the bloom gate (not ff6a00 in main.js - it is in a shapes/decor module, hunt there),
car neon outline + red tail lights + red column, rain streaks, pickup kinds (no medallion/gift/key exists), the 1,442 m hole.

## 12:20 - NEXT RUN STARTS HERE (main's priority order)

1. FAR ROAD GOES TEAL WITH DISTANCE (main 12:20, seen in /downloads/shots/cn-1-180.jpg). Black near the player, pale teal grey
   from mid frame to the horizon. Not the dashes - their glow is local. Candidates in this order: scene.fog (colour and near/far
   in CC), hemi/ambient light landing on roadMat (MeshStandardMaterial with roughness .98, colour ROAD_TINT), the road texture's
   own value, and whether the city module's haze pass sits over the deck. Test on the straight frame at s=330 where the distance
   is longest, and judge by the asphalt between the lights staying black to the horizon.
2. COIN = GOLD L MEDALLION (main 12:20). It reads as a flat orange ring and the row is a line of dim dots. coinFaceTex already
   draws an L inside a ring on the caps - the face is not reading at distance and the size is small. Medallion face, gold, glow,
   sized to read at 30 m.
3. Cars: neon outline, red tail lights, red column under them. 4. The white strip above the bloom gate (not in main.js - hunt the
   shapes/decor module). 5. Rain streaks. 6. Pickup kinds + the 1,442 m hole.
City branch lands separately: do not touch the city.

## 12:40 - city merged for real, far road fixed, coin medallion, the donut is a magnet
- CAUGHT: the 12:23 push wrote dist/index.html with the city tag but /tmp/lr-push/staging.html was copied
  BEFORE that step, so the first composite frames were the old page with no city module. The tag is on the
  page now (bundle main-BKRs-BgM.js + city-2026-12-08.js + neon-edges). Verify with document.scripts, not by eye.
- City module: install()/remove() touches only the level city's own facades (their colours go ffffff -> 8b8b8b and
  are restored on remove). None of mine: kerb strips, edge lines, dashes, coin material, road. Deck pixel mean at
  330: 5.9/12.5/14.0 before the city, 6.0/11.9/13.3 after - unchanged.
- FAR ROAD TEAL: root cause is that every deck light is additive and additive has no fog, so a kilometre of glow
  band + kerb columns + dash smears piled up into a teal slab. fadeFar(mat, near, far) patches onBeforeCompile with
  a smoothstep on view depth; applied to glowMat (45-165 m), kerbReflMat (40-150 m), dashReflMat (40-150 m). The
  non-additive lights (kerb strips, edge lines, dashes) are untouched, so the distance is black asphalt with bright
  lights. Frames: far-1-120/180/330.
- COIN: R .26 -> .33, flat gold disc, painted dark-gold L, raised rings and 3D L bars removed (they were the rings
  that made it read as a donut). Emissive .8 / metalness .55 so it stays gold instead of clipping to white through
  the bloom pass. Frame: coinlive-a (coins at 11 m), coin3-zoom.
- THE DONUT IS THE MAGNET PICKUP, NOT A COIN: at s=179 there is no coin object in the scene at all, and the orange
  ring on screen is makePU('magnet') = TorusGeometry(.38,.14), emissive ff5a1a at 1.6. A torus is literally a ring.
  Nothing changed on the pickups yet; needs Main's call (fill it to a disc, or leave the shape and dim it).
- Next: cars (outline, red tail lights, red columns), the white strip (not ff6a00 in src/main.js - it lives in a
  shapes/decor module), rain, pickup kinds, the 1,442 m pickup hole.

## 12:45 - near slabs at s=330: attribution corrected, still unidentified
- Ruled OUT the city module: with window.LOCKER_CITY.remove() the slabs are still in frame (slab-without.jpg). They are
  the level city's own geometry.
- Tried: darken every MeshLambertMaterial under the city group to 0x14161c. Verified at runtime on the live bundle that
  the 44,166-tri city-coastal mesh now carries 14161c. The frame at 330 is unchanged (blk-1-330 vs city2-1-330), so the
  slabs are NOT that mesh. Owner still unknown.
- Next: towerMat (main.js:261, emissiveMap winTex) is the only window texture in main.js and nothing there builds a mesh
  with it, so the window quads come from elsewhere. Fix probe_who.mjs (per-instance boxes for InstancedMesh, drop the 8 m
  minimum) and enumerate every mapped mesh covering the upper frame at s=330.
- Coin face mapping PROVEN: face-c0.jpg at 1.1 m shows the gold disc and the dark L on it. The L is small and the rim
  torus draws a bar across the face - bold the L, drop or thin the rim torus next run.
- Magnet horseshoe, cars, white strip, rain, pickup kinds: not started.

## 12:48 - slabs confirmed as the module's; coin bold L, rim torus gone
- Slab check, numeric, same crop (120,20)-(320,300) at 330: with the module 15.8/19.4/30.7, with window.LOCKER_CITY.remove()
  37.5/38.7/91.6. The region IS the module's near facades (low-res window texture magnified at ~5 m). Main is raising the
  texture resolution with the city agent. Closed on this side. The level-city Lambert darkening was reverted - it changed
  nothing and it was unreviewed.
- Coin: rim torus removed entirely (it drew the ring and cut across the letter); face is a bold dark L on the gold disc
  (stem 32..66 x 18..110, foot 32..102 x 78..110 on the 128 texture). face-c0 proves it reaches the pixels at 1.1 m.
- OPEN: at 11 m the coin is edge-on most of the time (coin4-zoom) because the coins spin, so the face - and the L - only
  shows for part of the cycle. Options: stop the spin, slow it, or hold the face toward the camera. Needs Main's pick.
- Still not started: magnet horseshoe (torus .38/.14 -> partial torus + two pole tips), cars, white strip, rain, pickups.

## 12:53 - coins face the camera
- Spin killed (main: "kill it and hold the face toward the camera"). Per-frame: the coin quaternion is built from a basis -
  local Y (the face normal) to the line of sight, local Z pinned to world up - so every coin is a flat medallion facing the
  player and the L stands upright instead of at a random roll. facing measured 1.0 on all sampled instances.
- The cap UVs rotate the painted face 90 deg on screen, so the L is drawn rotated back (ctx.rotate(PI/2)) and lands upright:
  face-c1z proves it at 1.1 m. coin6-zoom is the 11 m frame from the build before the rotation fix (L visible but sideways).
- NOT DONE: magnet horseshoe, cars (outline/tail lights/red columns), white strip, rain, pickup kinds + the 1,442 m hole.
  Main's priority if short: cars and rain first.

## 12:53 - next run: cars first (rain is off my list, Main has a module for it)
- Main's order now: cars -> white strip -> magnet horseshoe -> pickup kinds and the 1,442 m hole. Frame a car close and in view.
- What the car code already has (main.js 684-760): a neon tube around the silhouette, four tyres with rim caps, two red tail
  light panels (m.tail, colour .95/.05/.03) on the rear face at L/2, and a red pool on the road behind. src/neon-cars.js
  builds ten eras of body profiles. So the parts exist - the question the frame must answer is why they do not read: check
  whether the tail panels face the player, whether m.tail is additive/bright enough for the bloom gate, and whether the
  outline tube is above the gate at 0.78. The 'red column under the tail lights toward the camera' does not exist yet.

## 13:23 — calibrated car / pickup / outline values (main 13:19: "the single most useful thing in this run")

Staging bundle at this point: main-CxG0Hvmy.js. Source committed on src-2026-12-08.

CAR (use these for all seventy; the other agent must not guess them)
- Outline tubes: MeshBasicMaterial, toneMapped:false, color.setRGB(.02, .52, .70). Peak channel .70, deliberately under the bloom gate .78. Tube section 0.035 m (was .05).
- Tail bars: MeshBasicMaterial, toneMapped:false, setRGB(.78, .05, .03) — peak exactly on the gate: hot red, no clipping. Panel .52 x .20 x .07 at x ±.60, y .64, z 1.56.
- Lethal twin outline: toneMapped:false, setRGB(.70, .07, .045).
- Wheel rim caps: MeshBasicMaterial 0x6fb8cf, toneMapped:false.
- Body: MeshStandardMaterial 0x090c12, roughness .58, metalness .25. More metal or less roughness goes pale mint under the level hemi light.
- Glass: MeshBasicMaterial 0x070a10 (a standard material at roughness .3 gave a white specular panel on the side window).
- Road pool: additive plane, opacity .8.
- RULE: every car colour peaks under .78 except the tail bars. Above the gate the tubes bloom and their halos fill the body — that was the pale mass.

WHITE STRIP (fixed, proven at s=213)
- Lamp head / tunnel lamp / glow props share orangeMat: emissive 0x0ea5b7 at intensity 1.15 (was 2.0, which clipped every one of them to white and merged the halos into a sheet).
- Kerb reflector posts (every 15 m, both kerbs) have their own postMat: 0xffcf8a, emissive 0xffb060 at .5, so a run of them cannot read as one object.

PLAYER OUTLINE (fixed)
- The outline pass uniforms are rewritten by applyTheme on EVERY level start (main.js:1806). Editing the values at the pass construction does nothing. Real values now: uCore .16 / uHalo .26 (dark levels .34 / .42).
- The rim shader is weighted to one side: gain .42, pow 4.6, multiplied by (0.05 + 0.95 * side^3) with side = dot(viewNormal, normalize(vec3(-0.80, 0.30, 0.45))).
- Rim point light 0xff2a1a intensity 6 -> 2.2, distance 4.2.
- Measured on the same frame: red pixels on the figure 1,138 -> 181, peak 202/89/92 -> 153/42/54.

PICKUPS
- magnet was TorusGeometry(.38,.14) + a .85 halo sphere at .18: a glowing lasso. Now a horseshoe (torus arc PI*1.55, .34/.13, plus two pole tips), proven in shots/magnet2.jpg.
- Every pickup: halo sphere removed entirely (hmat opacity 0 and the mesh no longer added), emissiveIntensity .5 so all four sit under the gate. Shapes: shield icosahedron, magnet horseshoe, speed cone, boost octahedron.
- NOT frame-verified: shield / speed / boost close up. The one attempt framed the player instead of the pickup.

DASHES
- dashMat 0x0f5f6b -> 0x1d3f46; dashReflMat 0x3fe6ff at .55 -> 0x2a7a8c at .22. They read as paint now, not light bars.

SEEN BUT NOT CHASED (next run)
- In the shield probe frame at s=6 there is a very bright white column filling the left edge at close range. Not identified. Could be a near city facade or a lamp at 2 m. Needs the same treatment as the strip if it is a light.
- Car at gameplay distance (31.8 m, shots/carchase-carzoom.jpg) still washes pale; close range is right.
- Merge queue: city-2026-12-08 (proven), rain-2026-12-08 ead0475 (accepted), road-wet only on main's word, seventy-car branch not ready.

## 13:26 — the white shape at s≈227 is the road sheen plane (NEXT RUN: fix this first)

Raycast through it at the player's distance at s=227, four screen points: the object under the pale cream quadrilateral is a 2-triangle plane, MeshBasicMaterial, colour 0x8b8b8b, map roadSheenTex, opacity .82, AdditiveBlending, depthWrite off. That is wetMat, the wide additive sheen over the asphalt. Its vertex colour peaks above the bloom gate and the quad has no edge falloff, so it reads as a hard-edged cream panel on the road.

Proof it is not road-wet: rw-off.jpg and rw-on.jpg are the same s=226 frame on staging with the road-wet module (commit 9cd5405) injected into the page and installed, and the shape is in both.

FIX: pull wetMat opacity down from .82 and darken its vertex colour until the peak sits under the gate (.78), and fade the plane at its own edges so the boundary cannot show. Then re-frame at s≈226 in and out, and re-measure the car at 31.8 m afterwards — the pale wash on that car is probably this same sheen.

Probe used: probe_hit.mjs (raycast, prints material type/colour/map/opacity/blending/triangle count at four screen points). probe_rw.mjs injects /tmp/roadwet.js with addScriptTag and installs it, then shoots on/off.

## 13:26 — merge queue (not started, all closed and unowned)
- city-2026-12-08
- rain-2026-12-08 ead0475 (tag goes after the neon-edges tag, installs itself)
- roadwet-2026-12-08 9cd5405 (tag assets/road-wet.js, window.LOCKER_ROADWET.install())
All three approved by main. road-wet's file was fetched to /tmp/roadwet.js and proven installable on the current staging page. Seventy-car branch still not ready, main will say when.

## 13:28 — sheen value change landed (main-DBea0ZDr.js), structural half still to do
wetMat now: opacity .45, color 0x9a9a9a, additive, vertexColors. At s=226 the pale quadrilateral is gone (shots/sheen1-1-226.jpg). Still open, and they are geometry not values: a vertex-alpha falloff at the quad edges (the straight boundary is two triangles with no falloff), and pulling the near end back so it cannot sit under the player's feet at close range. Colour should go neutral, not warm.

NEXT RUN ORDER (main 13:26): 1) merge city + rain ead0475 + roadwet 9cd5405, 2) sheen geometry properly, framed at s=226 and close range in/out, 3) car at distance re-measured after the sheen.

## 13:30 — MERGE DONE (staging main-XqPLqQfO.js)
Staging page tags, in order: city-2026-12-08, neon-edges-2026-12-08, rain-2026-12-08 (ead0475), road-wet.js (9cd5405). Assets live in public/assets/ in the build tree (copied to dist/assets by vite) and were committed to the Pages repo. Verified: both asset URLs 200, zero page errors, LOCKER_RAIN and LOCKER_ROADWET present, scene 17 children, frame at s=226 (shots/merged-226.jpg).
IMPORTANT: the page tags live in dist/index.html only, not in the vite template. After every build, re-insert them after the neon-edges line before copying to staging.html.

## 13:30 — the warm band is NOT (only) the sheen
merged-226.jpg still shows a wide yellow-orange band on the road at the player's right, at s=226, AFTER wetMat was pulled to opacity .45 / grey 0x9a9a9a. So the band is either the sheen still, or one of road-wet's warm streaks drawn wide. NEXT RUN: toggle wetMat and LOCKER_ROADWET.install()/remove() independently on the same frame (four frames: sheen on/off x road-wet on/off) and follow the band. Then delete the sheen if the road still reads wet without it (main 13:28), else fix the module's warm streak width/alpha.

## 13:31 — the yellow band is ROAD-WET, not the sheen (measured)
Merged page, s=226, warm-pixel count in the road band right of the player: road-wet installed 24,595 warm px (mean 110); LOCKER_ROADWET.remove() 523 (mean 144). Frames: shots/band-on.jpg, shots/band-off.jpg. Cause: road-wet colours each streak from its emitter, and the kerb posts are now warm emitters (postMat 0xffcf8a / emissive 0xffb060 at .5) throwing 15-20 m streaks with a 2.7x halo.
FIX CHOSEN (main asked for a judgement, I said (a)): keep the post warm but drop postMat emissive .5 -> ~.18 so it still reads as a reflector and its streak is short and faint; if the wedge survives, go fully cool neutral. Do NOT put a brightness threshold in road-wet — it would blunt the red tail-light smears the owner's mockup asks for.
Probe: probe_band.mjs (warm-pixel counter over the band region, road-wet on/off).

## 13:33 — source published, neonV fixed, post fix measured as a NO-OP
- SOURCE BRANCH: src-2026-12-08 @ b942979c6329072251f7a315c95a1bc8017ca310 on GitHub. The car agent must rebase onto this, not wip 23d0197.
- neonV fixed in source: setRGB(.42,.17,.70) + toneMapped:false (blue was .95, above the gate). NOT deployed to staging yet.
- postMat emissive .5 -> .18, deployed in main-BZu2FVzS.js, measured: warm px in the s=226 band 24,595 -> 24,501. NO CHANGE. So the warm wedge is not driven by the post emissive. NEXT PROBE: enumerate road-wet's emitter list at s=226 and print each source's colour + brightness to name the actual warm emitter (it may be a lamp head, not a post). The road-wet agent is also adding a proximity fade, which may be the real fix.

## 13:35 — DECISION (main asked me to own it): the L6 spacing gate stays, 0.82 s is the floor
The hit box is now the real body length (4.6-5.5 m), so the general spacing gate's L6 floor of 0.9 s (65 m centre to centre) leaves 0.82 s of clear road against a 5.5 m body. Decision: ACCEPT 0.82 s as the real floor and do not grow the gate. Reasons: the real-length hit box is the fair car main already accepted; at L6 speed (~69 m/s) 0.82 s of clear road is ~56 m, far more than a lane change needs; and growing the gate would quietly soften difficulty, which is Hany's call, not mine. The deliberate pair keeps its own max(18, 0.60 s) + 5.6 m rule (car agent's fix, proven). If the L1/L2 clear rate comes back poor after the real hit box, that is the moment to revisit this, with the numbers.

## 13:52 run — road strip / disc / road-wet merge
- Deployed staging bundle `main-BcatTrdj.js` (git push from /tmp/lr-push, 200 from Pages).
- road-wet f9f4f7e merged at 13:47 and it alone killed the amber: road pixels at s=330 went (84,59,3) warm at 13:44 -> (1,1,1) at 13:47; frame mean (43.9,38.4,26.5) -> (11.6,16.5,26.4). Amber did NOT survive the merge, so road-wet stays in the build.
- Strip change landed anyway: `src/api/shapes.js` ribbon/glow material accent 0xff6a00 -> 0xb0763a, emissiveIntensity .9 -> .2 (paint, not light). Cannot be shown visually because the amber was already gone before the edit.
- Blue disc NOT FOUND on staging: raycast at s=331 hits only road/city meshes + invisible `redPool` (PlaneGeometry 1.5x3.4, visible:false) at 4.8-5.3 m. No additive `3aa0ff` quad in the scene. Blue-pixel scan of the road band: 3 px at 13:44, 0 at 13:51. Asked Main for the frame/s he saw it in.
- Open judgement for Main: road now reads darker than his strip-hidden target crop (target has visible blue asphalt light, mine near black). If he wants it lifted, raise road-wet values, never the bloom.
- Frames: /downloads/shots/roadcmp3.jpg (target | 13:44 | 13:51), road3-1-330.jpg, roadfixed-1-330.jpg.
- Next: car-at-distance pair frame on staging for the white body check.

## 13:58 run — road light back
- Confirmed road-wet IS drawing at s=331: road band (40,500)-(370,900) mean 6.06, 8.4% of pixels above 10/255 as loaded; calling install() a second time took it to 7.77 / 13.0%, so the module draws, weakly. My aAlpha attribute scan found 0 meshes, so the module's streak geometry attribute is named something else (find it before counting streaks again).
- Change landed: `ROAD_EMIS` in src/main.js was all zeros for every level (the asphalt had no unlit base at all) -> 0x141a24 cool for all six; road-wet `peak` .50 -> .62 in public/assets/road-wet.js. Deployed bundle main-q6yLP2sW.js, road-wet.js served with peak 0.62.
- Result at s=330, same chase camera: road band mean 6.06 -> 22.12, lit pixels 8.4% -> 81.5%. Frame reads as blue light lying on asphalt, brighter toward the kerbs, falling off into the middle. Frame: /downloads/shots/road4-1-330.jpg, comparison /downloads/shots/roadcmp4.jpg (target | road3 | road4).
- DEFECT in that frame, not fixed: a straight-edged lighter column under the player running to the bottom of frame. Raycast at s=331 puts a MeshBasicMaterial quad at 5.0 m from the lens at the player's feet, colour 8b8b8b, map, opacity .82, blending 2 (additive), 2 triangles. That is the old pool/sheen plane and it is still in the scene. Also a MeshLambertMaterial 8b8b8b, no map, 44166 tris at 5.5 m under him, identity unknown.
- probe_pool2.mjs (hides each additive quad / the lambert mesh and re-renders) timed out at 118 s because it fast-forwards 6000 ticks. Next run: cut the tick budget or find a direct s setter, then prove which mesh draws the column and delete it (Main: remove, do not soften). If a pool is wanted it must be a soft radial falloff in his own red, and he wants the frame before it goes in.
- Source: committed and pushed to src-2026-12-08.

## 14:00 — the band under the player is NOT the additive quad
- The 8b8b8b PlaneGeometry 1.5x3.4 additive quad at 5.0 m is already `visible:false` in the scene, so deleting it would change nothing. Left it alone.
- Hid all 35 additive transparent MeshBasic quads at s=331 and re-rendered: the band under the player is still there, both edges intact. Frame pair: /downloads/shots/poolcmp.jpg (left base, right with every additive quad hidden), /downloads/shots/pool-base.jpg, pool-hide.jpg. The band-region mean did drop 12.96 -> 8.45, but that is the cyan per-bar reflection quads at the frame edges, not the band.
- Near-camera object dump at s=331 (probe_band2.mjs) lists only player parts between 5 and 5.6 m; nothing plane-like on the road near the lens.
- Leading suspects for the next run: the wet deck layers in src/main.js ~line 292-306 (long soft streaks, one tiling texture, per-layer view-distance fade) and the 44k-tri MeshLambertMaterial 8b8b8b mesh seen 5.5 m under him in probe_pool.mjs. Bisect by hiding deck layers one at a time and re-rendering the band region (150,760)-(260,910).
- probe_band2.mjs and probe_pool3.mjs need chrome up in the SAME bash call (bash /tmp/chromeup.sh && node ...), otherwise puppeteer fails to connect: the previous call's chrome is killed when that bash call ends.

## 14:06 — the band is the road surface itself, not an object on it
- Measured, not guessed: at y=820 the profile across x=40..368 has a trough of 4-9 between x~152 and x~248 against 17-25 on both sides. It is DARKER, sharp-edged, lane wide, widening toward the camera. Main was right.
- Ruled out by test, each with the same frame and profile:
  - renderer.shadowMap.enabled is FALSE and no light in the scene has castShadow. It is not a shadow map. Setting castShadow false on every mesh changed the profile by 0.
  - the 8b8b8b 1.5x3.4 additive quad (redPool) is visible:false; hiding it changes nothing.
  - g.riderShadow is visible:false by design (owner 01:48 no shadow anywhere); hiding it changes nothing.
  - hid all 66 transparent additive meshes (MeshBasic + Shader), and each type separately: profile identical.
  - raycast at the band centre (200,820): first visible hit is the road itself (MeshStandardMaterial 0a0a0b, map, FrontSide) at 4.71 m. Nothing sits above the road there.
  - road-wet near fade 3.5/12.0 -> 2.5/6.5: zero pixel change, so reverted and re-deployed (staging main-PJRfU7qx.js then the revert bundle).
- So the band is baked into the road surface: either the road texture (roadTex) has a darker lane strip, or the chunk geometry/material for that lane differs. Next test: render with roadMat.emissive set to 000000 and with roadMat.map null, one at a time, and look at the profile. Then compare the road chunk meshes that share roadMat for a strip mesh.

## 14:08 — three spawner fixes, deployed, census still owed
All three in src/main.js, built into staging bundle main-Dd0jA4Gt.js (200 from Pages, staging.html serves it). Source pushed to src-2026-12-08.
1. Pair rule, line 1026: was `const rr2 = rng() < redP; const ov = carAt(so2, 2, rr2);` (second car rolled its own lethal independently). Now reads the lethal flag of the car spawned immediately before it and takes the opposite:
   `const firstLethal = !!(ents.length && ents[ents.length - 1] && ents[ents.length - 1].lethal); const rr2 = !firstLethal; const ov = carAt(so2, 2, rr2);`
   So the second car of a pair is the red twin exactly when the first was not: never two lethal, never none, no second roll. No extra rng draw, so the generator's stream and therefore density are unchanged.
2. Block spawn, line 1014: removed the primitive branch. Was `const ov = hash01(so * 3.7 + 11.3) < .16 ? OB.make(1, false) : carAt(so, 1, rr);` now `const ov = carAt(so, 1, rr);`. Every block spawn is a car from the deck.
3. Hit padding, line 1954: `.35` at each end -> `.12` on both bounds. Lateral test untouched.
OWED NEXT RUN: the pair census re-measure (34 identified pairs, count lethal 0 / 1 / 2). Not done because the run hit its limit. Also re-check that the 16% block change did not shift the measured hazard rate, and the full play pass L1-L6.

## 14:16 — pair rule now reads a local; census measured at the spawn site
- src/main.js: `let firstCarLethal = false;` declared just above the pattern branches (line ~1010) and set at each of the five spawn sites (`firstCarLethal = !!e.lethal;`). The pair branch uses `const rr2 = !firstCarLethal;`. The entity-array read is gone.
- Caught before deploy: in the wall branch the assignment first landed outside the `for` loop where `e` is block scoped. Moved inside the loop. Nothing shipped with it.
- Probe hook for the census: `window.__pairLog` in the pair branch records {so, so2, first, want, got, lane, lane2}. Set `window.__pairLog = []` before a run.
- Ground truth, probe_pairs.mjs, one continuous run to 13 002 m: 34 pairs, 34 consistent (got === !first), 0 inconsistent. Split: red first in 4 pairs, red second in 30. So every pair carries exactly one red car.
- RETRACTED: an earlier heuristic census (nearest preceding obstacle in a different lane within 120 m) read 5 pairs with 0 lethal, 5 with 1, 3 with 2. That pairing matched the wrong cars. The spawn-site log is the truth: 0 / 34 / 0.
- Hazard rate per level (probe_census3.mjs, same 13 km run, bucketed by S.level at sighting, samples 34.6/41/55.7/58.3/64.5/13.9 s): 0.64 / 0.80 / 1.17 / 1.13 / 1.49 / 1.80 per second against the calibrated 0.70/0.99/1.29/1.49/1.61/1.67. L6's sample is 14 s and level attribution is approximate, so treat the spread as noise until a longer run confirms it. The primitive removal keeps every spawn position and only swaps which car stands there, so it should not move the rate at all.
- Staging bundle main-CtpVwr02.js. Next: the L1-L6 play pass.

## 14:31 — stub out, L1 blowout identified, HUD verified
- src/main.js: the empty-chunk filler block is deleted outright (it built a 0.90 m cone stub, no family data, lethal false). `coneGeo` now has no call site. Empty chunk = empty road.
- Caught a build break doing it: the block's closing brace went with it and vite failed with PARSE_ERROR at main.js:1301. Fixed before deploy; always run `npx vite build | tail -2` and look for "built in", not just the exit code.
- L1 blown white mass: raycast at the blown pixels hits `city-farTall` (38 m) and `city-farLow` (95 m), BoxGeometry, MeshBasicMaterial colour ffffff, facade texture, toneMapped false. Tested and REVERTED: sky sun disc 1.3->.62 and halo .65->.42 (blown 4.45%), WIN_GLOW L1 1.3->.74 (blown 4.08%). Kept: facade tint clamped to .74 in public/assets/city-2026-12-08.js facadeMat (blown 3.92 -> 3.81%, i.e. nothing). The white is in texFar itself. OPEN DECISION for Main: toneMapped true on facadeMat, or a darker far facade texture.
- HUD vs live state, both match: s=384 -> L1 / 29.0 m/s / 3 lives / 0 coins / score 384 / 384 m; s=8202 -> L5 / 62.0 m/s / 3 lives / 40 coins / score 601 / 201 m (= 8202 - 8001).
- Level frame means (level starts): L1 67.6, L2 17.0, L3 11.1, L4 14.2, L5 38.3. L2 is in the dark band with L3/L4 by design, not a dip.
- Still owed: L6 coverage, customer/admin pass, the 15-20 s clip with a pair in it (CDP Page.startScreencast at 412x915, real chase camera with HUD).
- Staging bundle main-C2_pDe4r.js.
- 14:32 CONFIRMED on the live page: staging serves ./assets/main-C2_pDe4r.js, build tag 12081230-o8. Over 10,002 m of play: 235 obstacles, 0 with a ConeGeometry child, 0 with the 0.90 x 0.70 stub body. The review's 11 cones were counted on main-DjG2WPSu.js / build 12081226-2j, which was the deploy before the stub deletion: my first build after deleting the block failed (PARSE_ERROR, stray brace) and that deploy pushed the previous dist. Always check `✓ built in` in the build output and the bundle hash changing before pushing.

## 14:36 — customer/admin UI pass on main-C2_pDe4r.js (build 12081230-o8)
- Start screen at 412x915: title, V6 tag, score 0 / best 0, build id, buttons ابدأ / طريقة اللعب / الإعدادات / الشكر والتراخيص / الخصوصية, EN/عربي toggle, level buttons 1-6. Renders clean, no console errors.
- ابدأ with a real pointer tap starts the run (HUD 28.1 m/s, 3 hearts, score 17, 0 coins, mute/pause corners, car with red tail lights ahead). A programmatic element.click() does NOT start it (run stays paused at s=12) - headless artefact, use page.mouse.click on the button centre (206, 457).
- Pause + resume work. Settings panel renders RTL with sound / music / vibration / quality / difficulty / auto + رجوع, nothing clipped.
- Known, not fixed per Main: the blown city facade is visible in live play on the right of frame.
- Screenshots: /downloads/shots/ui-start.png, ui-play2.png, ui-pause.png, ui-settings.png, ui-sheet.jpg.
- STILL OWED: the 15-20 s clip with a pair in it (CDP Page.startScreencast at 412x915, real chase camera with HUD, mux with ffmpeg). Everything else in the freeze list is done.

## 14:40 — FINAL BUNDLE main-yEMzEluy.js (facade test reverted)
- RULE, from Main: read the build line, not the exit code. A `npx vite build` that fails still lets the next command push the previous dist, so the bundle name never changes and the deploy looks fine. Check for `✓ built in` AND that the bundle hash changed before pushing. This cost a full review cycle on the cone stub.
- Facade test result: at runtime, dimming 8 city-* textured toneMapped:false materials to .45 moved the right-hand live-play region from 20.7% white / mean 137.4 to 6.5% / 95.4. Deploying the facade tint at .45 moved it only to 19.3% / 133.8, so the facade sets are NOT the ones carrying the white mass. Reverted to the accepted tints.
- Next step for the blowout: probe_facade.mjs method, one city-* set at a time, find the set that takes the region to ~6.5% white, then change that one.
- Frozen state: bundle main-yEMzEluy.js (200 from Pages). Cone stub out (0 cones in 10,002 m). Pair rule 34/34 one lethal. Hit padding 12 cm. Every block spawn a car. HUD verified at s=384 and s=8202. Customer/admin pass clean. L6 covered by the independent pass.
- STILL OWED: the 15-20 s clip with a pair in it (CDP Page.startScreencast at 412x915, real chase camera with HUD, mux with ffmpeg), and the blowout set hunt.
