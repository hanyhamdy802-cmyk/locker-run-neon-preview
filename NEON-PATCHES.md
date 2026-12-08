# Neon reskin patch log (build agent, 2026-12-07 22:1x-22:3x)

All edits are in the source tree (`/downloads/lr-src`), no minified patching. Build: `npx vite build`.
Nothing touches lanes, scoring, hearts, the run end, the speed table or the difficulty.

## index.html (UI, all screens)
- Palette swapped orange -> neon: accents #ffc766 -> #7ef2ff, gradients #ffd27a/#ff6a1a -> #8ef6ff/#22d3ee,
  button fill #ffc766/#ff7a1f -> #7ef2ff/#0ea5b7, borders #ff8c28 -> #7ef2ff, backgrounds -> #05070f / #060a18,
  glow shadows -> cyan, radius 6px -> 10px.
- Start-screen tagline place name removed: «V6 · دائرة صناعية معلّقة» -> «V6».

## Level naming (his 22:15 instruction)
- `src/config/DifficultyTable.js`: NAMES -> LEVEL 1..6, NAMES_AR -> «المرحلة ١»..«المرحلة ٦».
- `src/main.js`: both `banner()` calls now pass the Arabic number label as the big line and the English
  number as the small line. No place, area or market name remains in any game text.
- City environments, skyline and geometry untouched by the naming change.

## Level 1 theme + lights
- `DifficultyTable.js` THEME[0]: fog 0x0a1024, hor [.18,.62,.95], mid [.38,.12,.70], hs 0x5fe6ff, hg 0x2a1050.
- `main.js`: hemi 0x66e6ff/0x2a1050 @0.9, sun 0x7fd8ff @0.85, ground plane 0x060812,
  scene.environmentIntensity .9 -> .32.

## Coastal city (level 1) -> neon night
- `src/cities/01-coastal.js`: environment sky/fog/lights retinted (near-black top, violet mid, cyan horizon,
  fog #08111f 60-420 m, cyan sun, cyan hemi, violet ambient); PAL retinted to near-black masses with
  cyan lit windows and cyan lamps. Geometry, layout, skyline unchanged.

## Road
- `main.js` roadTex: base #3c3639 -> #151a24; hazard edges #ff8a2a/#c9791f -> #0e3a4a/#12455a;
  lane markings #eee -> #7ef2ff.
- roadMat: roughness .75/.52 -> .62, metalness .12/.28 -> .18, envMapIntensity .18.
- ROAD_EMIS[0] -> 0x05090f, ROAD_TINT[0] -> 0xbfe8ff.

## Kerb (his 22:26 requirement)
- Continuous neon top strip -> segmented bars: alternate 2 m interval skipped (bar 2 m, gap 2 m).
- Road-edge glow quad: same segmentation, IN 1.8 -> 1.7, additive, opacity .5, colour 0x22d3ee
  (was 0xff6a1a warm). stripMat 0x22d3ee / emissive 0x0ea5b7 @1.7.

## Player + props
- rimMat outline: warm 0xffe2b0 -> red 0xff3b30 (red stays the player's alone).
- Coins: geometry rotated flat (cylinder no longer rotated to face the camera), emissiveIntensity 1.7.
- Red pool under the player: radial additive plane 3.2 m, follows the shadow disc (opacity .6, currently
  reads weak in frame).

## Gantry / signage
- lockerTex: dark glass #060a14 panel, cyan #22d3ee stroke and glyphs, gold #ffc84a word (was orange).

## Sky + distant skyline
- Sky shader: below-horizon low -> violet, sun glow -> cyan-white, horizon haze band -> cyan.
- Distant skyline ring: palette -> near-black violets/blues, window strips -> cyan.

## Capture harness
- `shot5.mjs`: serves dist, headless Chrome (swiftshader), waits for boot, startRun(777,0), steps the sim to
  the target distance, calls `g.upd()` for HUD sync, hides the transient banner, screenshots.
- Note: screenshotting past ~400 m crashes the renderer (swiftshader memory); 150-200 m is stable.

## Still open
- Runner on foot from man.glb's run clip (board + skating pose still in the build).
- Neon car obstacles (still the old blocks).
- Kerb bar reflections on the road need to read as discrete pools, not a sheen.
- Red pool under the player is too weak.
- Building emissive signage; coin reflections.
- Sonic speed/difficulty patches (approved numbers) not applied yet.
- Preview deploy to its own Cloudflare Pages project.

## Next-run plan: runner on foot (start here)
- The avatar is man.glb driven by `src/rider/RiderRig.js` (procedural rig: feet are IK-placed onto the deck plane,
  `boardP`/`boardQ` from `src/rider/board.js`), and a separate `board` prop is positioned in `main.js`'s rider block
  from `window.__rigBoard`.
- To get the on-foot runner: (1) hide the board prop and its inverted-hull outline; (2) stop placing the feet on the
  deck plane and instead play man.glb's own `run` clip through an AnimationMixer bound to the avatar scene graph;
  (3) keep the collision height (RIDER_H 1.62) and the camera as they are, so speed/difficulty work is unaffected;
  (4) keep the red rim outline (rimMat) and the red pool following the avatar root, not the board.
- Verify with shot5.mjs at 150 m, then re-check the jump arc: a run clip has no board pose, so the airborne frame needs
  a lean/leg tuck or the feet read as standing still in the air.

## Build/verify
- `npx vite build` from /downloads/lr-src (three 0.187 + vite 8.4 installed). Output goes to dist/.
- Capture: `node shot5.mjs` (headless Chrome, swiftshader). Stable up to ~200 m; beyond that the renderer process
  dies during captureScreenshot.
- Patched tree snapshot: /downloads/lr-neon-src-wip.zip

## Runner on foot - DONE (22:47)
- `onRiderModel()` now builds an AnimationMixer on the model and plays man.glb's own clip (`run`, falling back to
  the first clip), stores it as `window.__runMode = {mixer, clip, clips}`, and hides the board prop
  (`board.visible = false`, `window.__rider.board.visible = false`).
- The per-frame rider block now runs `window.__runMode.mixer.update(dt)` and SKIPS the procedural rig pose machinery
  (`Rg.setPose` / `Rg.update`) while the clip drives the skeleton. Collision height, camera, speed table untouched.
- Result: the rider runs on foot, mid-stride, arms bent, no board. Verified in frame L11.

## Road brightness - measured, not guessed
Method: mean luminance of the road region (rows 70-90% of the frame, columns 10-45%), plus a full-light probe in the page.
- L6 88.3 -> L7 77.4 (base darkened; barely moved)
- Setting roadMat.envMapIntensity 0.02 changed nothing: 77.7 -> 77.4. The sheen is NOT the sky env reflection.
- Page probe: all lights off -> L 4.1; road colour+emissive forced black -> 60.7; specular removed
  (roughness 1, metalness 0) -> 28.8. So the pale road was SPECULAR from the scene lights (sun + hemisphere + the
  player's spot), not the environment map and not the additive kerb glow (hiding all 14 additive meshes: 66.7 -> 66.1).
- Fix applied: roadMat roughness .92, metalness .02, envMapIntensity .02; road base #05070a; ROAD_TINT[0] 0x5c7482;
  hemi 0.55, sun 0.55.
- Result: road mean luminance 37.9 (p90 75.0). Target from main is 25-35, so one more small step is still owed.

## Sky - NOT done, diagnosis so far
- Measured row means: rows 16-31% of the frame are a flat saturated blue (RGB 0,0,117 at the worst row), the horizon
  rows 43-52% are dim (20,44,48). Main wants a narrow bright cyan-teal band at the horizon (G,B > 140) falling off
  fast above it.
- Raycast at 20% and 28% frame height hits the game's own sky shader (uniforms sunDir/hor/mid) at 696 units, so the
  flat blue IS the game sky, not a leftover module sky and not the skyline ring.
- Suspects left to test: the sky shader's `mid`/`topc` uniforms after `blendTheme` (THEME[0].mid [.16,.04,.34] and the
  city env mid '#241357' competing), and the below-horizon/haze mix order. Next run: print the live uniform values and
  the rendered colour for a few h values before changing anything.

## Capture + measurement harness
- `shot5.mjs` writes a frame; `measure.py <png>` prints road-region mean luminance, horizon-band mean RGB and frame
  mean luminance. Sample the PNG before reporting a change; main asked for the numbers, not an opinion.

## Bloom (wired, NOT yet visibly working) - 22:55
- `main.js`: imports EffectComposer / RenderPass / UnrealBloomPass / OutputPass from three/examples/jsm/postprocessing.
  Composer is built just before the resize handler (scene + camera exist there): RenderPass -> UnrealBloomPass ->
  (OutputPass removed, see below). `resize()` calls `composer.setSize(w,h)`. The rAF loop renders through
  `composer.render()` instead of `renderer.render()`.
- Current params: strength 1.3, radius 0.6, threshold 0.45. Exposed as `window.__bloom`, composer as `window.__composer`.
- OutputPass was added, then removed: with it in, the whole frame darkened (double tone mapping - the renderer already
  applies ACES in the material shaders). Removing it changed nothing measurable, which is itself a clue.
- Evidence that bloom is NOT doing anything visible yet: setting strength 1.25 -> 3 and threshold 0.32 -> 0.08 left the
  sampled frame numbers essentially unchanged (road L 37.3 -> 38.7, frame mean 25.5 -> 27.2, horizon band identical),
  and the frames show no halos on the kerb bars, coins or signs.
- Next run, in this order: (1) confirm the composer is the surface being captured (compare a frame with composer.render()
  vs renderer.render() to a marker pixel); (2) build the composer's render targets explicitly as HalfFloatType and check
  `renderer.getRenderTarget()` inside the loop; (3) if the pass chain is fine, raise the emissive values of the kerb bars
  and coins above 1.0 in linear space (currently stripMat emissiveIntensity 3.2) and re-check; (4) only then tune
  threshold/strength by eye. Do not ship bloom until a frame shows halos.

## Road, still open
- Latest measured road mean luminance: 37.3-38.7 (target 25-35). ROAD_TINT[0] is now 0x2c3a4a (cold blue-grey, was teal
  0x5c7482) and the base is #05070a; the remaining brightness is diffuse + a little specular from the hemisphere and sun
  at 0.55 each.

## Sky band, still open
- Row means at the last frame: rows 18-30% are a flat saturated blue (0,0,106 / 1,1,113), rows 42-50% are dim
  (35,37,44 / 21,48,56). Coastal env sky is now top '#02030a', mid '#3d1f6e', bottom '#4df0ff' and the shader's horizon
  haze band was strengthened to `smoothstep(.16,0,h)*1.0` with a cyan mix - the measured rows barely moved, so the
  uniforms the shader actually receives are not the ones being set. Print `sky.material.uniforms.{hor,mid,topc}` live
  next run and compare against the THEME and city-env values before changing anything else.

## ROOT CAUSE FOUND: sky uniforms were NaN (fixed), composer/loop never ran (open)
- `swapCity()` did `tgt.hor.set(e.bottom); tgt.mid.set(e.mid)` where `e.bottom`/`e.mid` are hex STRINGS. Vector3.set
  with a string gives NaN. Read live from the material: sky uniforms were hor [NaN,NaN,0.95], mid [NaN,NaN,0.34].
  Fixed by converting through THREE.Color. This is why no sky colour change ever moved a pixel.
- Render loop counters (`window.__loopFrames`, `window.__composerFrames`) prove the rAF loop NEVER runs in the headless
  capture harness: both read 0 after a full capture. Every captured frame so far came from the direct renderer path, so
  all bloom parameter results measured before this were meaningless.
- Forcing `composer.render()` in the harness gives an almost black canvas (road L 7.2 vs 38.5 direct, horizon reads the
  page background 5,7,15), so the composer pass chain does not draw the scene. Fix before judging bloom.
- Two canvases exist: the renderer's (390x844, the one screenshotted) and a second visible 195x422 canvas that is not the
  renderer. Identify it next - first suspect for any surface that ignores uniforms and bloom.
- Not CSS: body and #stage are rgb(5,7,15), background-image none, canvas alpha true.

## Next-run checklist (in order)
1. Make `composer.render()` draw the real scene: check render target sizes against `renderer.getSize`, drop the copy
   pass experiment, try RenderPass only, then add bloom.
2. Make the harness drive the real loop or the composer and ASSERT `window.__loopFrames > 0` before writing a PNG.
3. Identify the second canvas.
4. Re-measure the sky after the NaN fix (it still measured flat: rows 18-30% unchanged, horizon 25,45,50).
5. Only then tune bloom (threshold ~0.5, strength ~1.0) and continue: road to 25-35, per-bar reflections, coins, red pool,
   neon cars, speed/difficulty, preview deploy.

## Composer attempts this run (all failed, tree reverted to the last booting state)
- Explicit `new WebGLRenderTarget(1,1,{type:HalfFloatType, depthBuffer:true})` passed to EffectComposer: the app fails to
  boot (harness times out waiting for `window.__g`). Reverted.
- Chain RenderPass -> UnrealBloomPass -> OutputPass (OutputPass last): also fails to boot in this build. Reverted.
- Working configuration kept: EffectComposer(renderer) with default targets, RenderPass -> UnrealBloomPass ->
  ShaderPass(CopyShader). App boots, captures work, but composer.render() still draws a black frame while
  renderer.render() draws the scene, so the composer path is unproven and the harness uses the direct path.
- Next run: drive frames deterministically (call the game's tick N times, render once), and debug the composer by
  dumping its writeBuffer to a PNG per pass. Launch Chrome with --disable-background-timer-throttling and
  --disable-renderer-backgrounding, and assert `window.__loopFrames > 0` before any capture is trusted.

## BLOOM WORKS (23:17) - root cause of the black/transparent composer
- Proof of the transparent-output theory: with the page background set to magenta and the harness rendering through the
  composer, the frame came back magenta (horizon RGB 255,0,255). The composer was handing the screen nothing.
- Root cause: EffectComposer's default render targets are HALF-FLOAT. Under swiftshader a plain UnsignedByte
  WebGLRenderTarget renders fine (readback [0,0,79,255]) but the half-float targets used by the composer produce an
  empty buffer, so RenderPass -> bloom -> output all composited nothing.
- Fix: construct the composer with an explicit byte target at full size:
  `new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, {type: THREE.UnsignedByteType, depthBuffer: true, stencilBuffer: false}))`
  and use the official chain RenderPass -> UnrealBloomPass -> OutputPass. (The earlier "OutputPass breaks boot" was my own
  bug: I had replaced its import line with the CopyShader import, so OutputPass was undefined.)
- Bloom params now: strength 0.75, radius 0.45, threshold 0.7. Exposed as window.__bloom / window.__composer.
- Frames now show real halos: coins glow, the red pool glows, the kerb bars glow, the runner is rim-lit.
- CAVEAT to check on a real device: byte targets clip at 1.0, so the look tuned here is a swiftshader approximation. A
  real GPU will run the same chain on float targets and bloom more strongly at the same numbers. Verify in a real browser
  (cloud browser on a preview deploy) before this is shown to the owner.
- Open tuning: the runner's chest/head still blows out white (bloom + the white spotlight rim key, now 11 from 26).

## Harness notes
- `shot5.mjs` renders through `window.__composer` when it exists (falls back to renderer.render) and hides the banner.
- The rAF loop still does not run in headless; frames are driven manually (step the sim, then one composer.render()).

## SKY ROOT CAUSE COMPLETE (23:26)
- The same NaN bug existed on `topc` too: `sky.material.uniforms.topc.value.set(e.top)` with a hex string. Proved live:
  forcing topc green changed the top pixel, forcing mid red changed nothing - so the top of the frame was driven by a NaN
  uniform, which rendered as saturated blue (0,0,226). Fixed through THREE.Color like hor/mid.
- After the fix the sky is a real gradient: row 6% RGB 12,12,18 (near-black), rows 16-26% 40-54 / 65-72 / 107 (cyan-blue),
  falling off into the skyline. Toning applied after the first (too bright) result: coastal bottom '#2aa8c8',
  THEME[0].hor [.10,.62,.74], shader haze band smoothstep(.10,0,h)*0.55.
- Open: main wants a NARROW bright cyan-teal band with G,B > 140 right behind the skyline. Current horizon rows measure
  56,72,61 - the band is too dim and too diffuse now.

## Player silhouette
- rimLight (the white point light at 38, behind him) -> red 0xff2a1a at 6. fillLight 7 -> 0.5. rimKey spotlight 11 -> 0
  (off). The avatar's own materials are darkened to 22% colour / 10% emissive on load. He now reads as a dark figure with
  a red edge and the red pool under him, not a white blob.
- The red pool is still a wide pink ellipse: needs half the radius, a deeper red, lower opacity and a streak.

## Road, current number
- With bloom on and the player lights fixed, road mean luminance measures 18.7 (target 25-35). It is now too dark rather
  than too bright; the remaining step is to lift it into the band without bringing back the specular sheen.

## WET ROAD (23:41) - the item main ranked above everything else
Three pieces, all built from the source, none of them a grade:
1. PER-BAR REFLECTION QUADS, built with each chunk: for every lit kerb bar, a mirrored quad on the road surface, the bar's
   own 2 m length, reaching 3.8 m in from the kerb, additive, with vertex alpha falling off across the width (1.25 -> 0 at
   the far edge). One merged mesh per chunk, so it costs one draw call per chunk, not one per bar.
2. COIN REFLECTIONS: an instanced soft gold streak on the asphalt under every coin, oriented in the road frame, scaled to
   zero the frame the coin is collected.
3. WET SHEEN: the asphalt mirrors the bright band low on the horizon, so the road carries a soft cyan wash that is zero at
   both ends of an 80 m plane and peaks in the middle. First attempt was 3x too strong (road mean 57.3, read as grey fog);
   the version that ships is a quarter of it.
Measured, with bloom on: road mean luminance 29.2 (target 25-35), p90 38.0, frame mean 41.8.

## Other fixes in the same batch
- Red pool: plane 1.5 x 3.4 instead of a 3.2 m disc, opacity .40, texture deepened to true red with the pink stop removed.
- Kerb bars: face narrowed .12 -> .07 m, colour 0x22d3ee -> 0x00d8ff, emissive intensity 3.2 -> 2.1. Reads as a tube with
  dark between bars instead of a pale block.
- Lane dashes: 0x1b4653 -> 0x08161c, shorter and thinner. Almost gone, as in the concept.
- Sky: a narrow band (smoothstep .012-.042 up, fading out by .098) at vec3(.09,.82,.95) mixed at .80, on top of a weaker
  wide haze (.28 instead of .55). In the frame the band measures around 140,205,220 at its brightest rows.
- Coins: radius .20 -> .26 (68 cm), emissive 1.7 -> 0.72 so they sit under the bloom threshold; the gold over the rider's
  head in the last frame was a coin's halo, and it is gone. Bloom strength .78/.80, radius .30, threshold .72.
- The rider has ONE material (Material_1, grey). There is no separate hair or skin material to darken: what read as a
  glowing gold head was always the coins' bloom, not his hair.

## ROAD BECOMES BLACK, LIGHT BECOMES DISCRETE (23:45) - main 23:42 direction
- WET SHEEN DELETED from the scene. Mirroring the horizon band was what turned the surface into a teal runway. It stays in
  the file, `visible = false`, so the log can name what was removed.
- ROAD COLOUR NEUTRALISED: ROAD_TINT was a per-level palette (L1 0x2c3a4a blue-grey, and four pale tints) and ROAD_EMIS was
  0x1a1512 warm brown. All six levels now 0x14171c tint / 0x070809 emissive - no colour cast at all, so every colour on the
  road comes from a light sitting on it. This was the "whatever is tinting it green" answer: the road's own tint plus the
  cyan hemisphere light.
- PER-BAR REFLECTIONS: reach 3.8 m -> 2.0 m, intensity 1.25 -> 0.42, falloff exponent 1.7 -> 1.35. They are now separate
  pools under each bar with black road between them; you can count the bars by their reflections.
- COIN REFLECTIONS: width .34 -> .22, length 1.5 -> 1.15, texture alpha cut. Narrow streaks instead of blobs.
- RED POOL: opacity .40 -> .82. Readable again, tight and red.
- FOG: FOG_MAX .24 -> .055 and the fog colour multiplier .45 -> .16 of the level horizon colour, density .0035 -> .0052.
  The distance now fades toward black with the skyline band glowing through it, instead of dissolving into flat mid-blue.
- CONTRAST: hemisphere light .72 -> .36, sun .55 -> .30. Blacks are black now; the bars, coins, red pool and horizon band
  are the only bright things.
- COINS: a raised L added to both faces of the coin geometry. Open item: at 20-30 m the L is 4-6 px and does not read yet -
  the coins still look like flat gold hexagons. Needs a bigger, higher-contrast face (or a billboarded one).
Measured after this batch: road mean luminance 12.7 (p90 18.7), frame mean 33.4.

## COINS + NEON CARS (23:50)
- COIN FACE: coinMat now carries an emissive map drawn on the coin's own cap UVs - dark face, bright gold ring at the rim,
  and a gold L in the middle - so a coin reads as a coin at 30 m. Confirmed in the L41 crop: the coins now read as gold rings
  with a face instead of flat hexagons. The raised L geometry added earlier is still there and is now redundant.
- NEON CARS: the default obstacle (type 'block') is no longer a block. It is a car built from the OB prefab:
  dark body 1.9 x 3.1 m, glass cabin, a cyan neon tube along the roof line and down both flanks, a violet roof bar, four
  tyres with cyan rim caps, two red tail lights facing the player, a cyan rear bar, and a red additive pool on the road
  behind it. Hitbox unchanged (h 1.45, d 1.5) so the car reads bigger than it collides, which is the safe direction.
- NOT YET VERIFIED IN A FRAME: the car has not been captured. The harness that walks to the next 'block' overshot its time
  limit twice and the last browser run was killed mid-screenshot. Next run: capture at a block 10-14 m ahead, check the
  silhouette at that distance, then convert the other obstacle types (crate, barrel, cone row, pillar) to cars as well.

## CARS + FOG (00:05)
- CAR PREFAB verified on screen (lr-neon-L44.png, car placed 12 m ahead of the camera in the real scene): dark body, cyan
  neon tube along the roof and both flanks, glass cabin, red tail lights facing the player, cyan rear bar, four tyres with
  cyan rim caps, red pool on the road behind. Reads as a car from behind at 12 m and at 30 m.
- EVERY OBSTACLE TYPE IS NOW A CAR, all from one builder (carBuild) with different proportions:
  default = sedan (cyan outline), case 2 = tall narrow van (cyan), case 3 = low sports car (violet outline),
  case 4 = taxi (gold hazard-material outline), case 5 = compact (cyan). Hitboxes unchanged.
  Only the sedan has been seen in a frame; the four variants share the builder but have not each been captured yet.
  Case 1 stays the overhead gate sign: it is the slide-under obstacle, not a vehicle.
- NEON LEVEL ON CARS: tuned down twice. At 1.5-2.0 linear the tubes blew to white under bloom; they sit at .72-.95 now, so
  they read as coloured tubes with a tight halo instead of a white slab.
- FOG: FOG_MAX .055 -> .022. At .055 the far road measured 76 luminance - the brightest large area in the frame, brighter
  than the sky band - which collapsed the depth. The road now fades to black in the distance with the band glowing above it.
- SKY BAND: peak moved down to the skyline edge (smoothstep .008-.030 in, fading out by .080).
Measured: L45 road mean 12.7, frame mean 32.5; L44 road mean 16.8.

## Deploy route (2026-12-08, ~00:20)

Cloudflare Pages via API is broken at account level for new projects on account 2ab1620653005ff2f085aa381e35a7c0:
- Deployments 97c54bba, 49aab56c, f81e8a76 all reported "success" in the API, yet every URL returned HTTP 404 with `content-length: 0` and `cache-control: no-store`.
- Reproduced on a fresh project with a single-file test deployment (same 404).
- Existing projects still serve: locker-egypt.pages.dev 200, locker-store-preview.pages.dev 200.
- Dashboard direct upload also fails: "Preparing upload" sticks at 0 B, console `NotFoundError: A requested file or directory could not be found`.
- Conclusion: not a build/config problem. Treat Cloudflare Pages new-project deploys as unavailable until the account issue is fixed.

Preview deploy used instead: public GitHub repo `hanyhamdy802-cmyk/locker-run-neon-preview`, Pages from branch `main`, root path.
- URL: https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/
- Files pushed with the Contents API (empty repos reject /git/blobs with 409 "Git Repository is empty"; PUT /contents/<path> works, then POST /repos/{o}/{r}/pages).
- vite base is './', so the bundle works from a project subpath unchanged.
- Verified live: page 200, main-CFNtuzqQ.js md5 matches local build, man.glb 13,051,272 B served, zero page errors, zero failed requests, run reached 155.7 m / 11 coins, HUD correct.

## Speed and difficulty patch (2026-12-08, ~00:30)

Applied from main's Sonic benchmark (21:23) with main's corrections (21:23:48). All of it is contained in src/main.js and reversible.

| constant | before | after |
| --- | --- | --- |
| level base speed | SPD[l][0] = 26 / 32 / 39 / 48 / 58 / 70 (89-97% of top) | BASE = 0.70 x top = 20.3 / 24.9 / 30.1 / 36.1 / 43.4 / 50.8 |
| acceleration | no real accel: S.mul eased .88 -> 1.0 in 1.2 s | 0.15 x top per second = 4.35 / 5.30 / 6.45 / 7.70 / 9.30 / 10.88 m/s^2 (2.0 s base -> top) |
| target speed in a level | speedAt(s): held base, +ramp only in the last 30% of the level | the level's own top (unchanged), reached 2.0 s after the level starts and held |
| camera look-ahead | fixed 12 m | v x 0.45 s (9.1 m at L1 base, 32.6 m at L6 top); start and game-over framing unchanged |
| obstacle gap floor | none (hand-set GAP bands only) | derived clamp top x (reactionMin + 0.115 s) = 19.3 / 21.8 / 24.3 / 27.6 / 30.7 / 33.7 m, applied with max() in the two spacing passes |

Untouched, as instructed: SPD table and every top speed, jumpVelocity 10.526316, gravity 27.700831, slideDuration 0.7, lane speed, laneChange 0.14 s input window, hearts 3/3/3/2/2/2, density multiplier, the GAP table itself, and the track layout.

The gap floor is inert today: every GAP band already sits above its floor (L4 28 vs 27.6, L5 31 vs 30.7, L6 36 vs 33.7), so no row moved and nothing was re-densified. It only bites if a band is later tightened.

Measured on the deployed build: L1 launch 17.9 -> 29.0 m/s in 2.6 s (19.3 / 20.8 / 22.2 / 23.7 / 25.1 / 26.6 / 28.0 / 29.0 sampled every 0.33 s); L6 entry 51.7 -> 72.5 in 1.92 s.

### Roof fix completed
The thin roof tubes had only been applied inside the shared carBuild (variants van / sports / taxi / two-parked). The default neon sedan still carried the 1.6 x 1.5 violet slab at y 1.20. Replaced with two 0.05 m cyan tubes along the cabin roof edges, same section as the flank tubes, so all six types now match.

### L4 "black level": harness artifact, then the real finding
CORRECTION. The black L4 frames came from the capture harness: g.advance() teleports the player without running the level's city/theme swap, so the camera sat in a level with no scenery. Driving continuously from the start, L4 measures frame mean 40.2 / 23.0 / 42.1 / 62.7 / 68.0 at 5,100 / 5,250 / 5,400 / 5,550 / 5,700 m. L4 is not black.

What is actually wrong: L4 (and L2, L3, L5) render as DAYTIME levels. Each city module ships its own env (sky top/mid/bottom, fog, hemi, sun) and swapCity hands that to the game sky and lights, overriding THEME. Only 01-coastal was converted to a neon night palette. Still daylight: 02-oldquarter (#f6e8c8 sky bottom, #e9dcc0 fog), 03-industrial (#d7cfc0, #b9b8b2), 04-mountain (#eef2e4, #cfdcd6, pine greens), 05-glass (#dceffb, #c9e1f4). 06-megacity was already night.
Fix shape: a per-module neon env pass over those four city files. Not a THEME value, not started.

## City modules: neon night environment pass (2026-12-08, ~00:37)

Root cause of the daylight levels: each city module ships its own env (sky top/mid/bottom, fog, hemi, sun) and swapCity hands that to the game sky and lights, overriding THEME. Only 01-coastal had ever been converted to a neon night palette; 06-megacity was already night. 02, 03, 04 and 05 were still daylight.

Converted (env only, geometry and PAL untouched):

| module | was | now |
| --- | --- | --- |
| 02-oldquarter | sky bottom #f6e8c8 cream, fog #e9dcc0, sun 1.0 hemi 1.0 | night indigo with a sodium amber band (#04040c / #241236 / #b26a28), fog #120b12, sun #ffb066 0.55, hemi #3a2a55 0.5, violet ambient 0.2 |
| 03-industrial | sky bottom #d7cfc0, fog #b9b8b2 | near-black with a teal horizon (#03050a / #123040 / #1f7f8f), fog #0a1014, sodium sun #ffa24a 0.7, hemi #1f6f7a 0.7, blue ambient 0.18 |
| 04-mountain | sky bottom #eef2e4, fog #cfdcd6, sun 2.3 hemi 1.0 | night with a cold cyan ridge band (#02030a / #101a33 / #2b5c78), fog #080d14, sun #6fb8d8 0.35, hemi #1d3a52 0.45, violet ambient 0.16 - pines and trestles read as dark silhouettes |
| 05-glass | sky bottom #dceffb, fog #c9e1f4 | night magenta-to-amber horizon (#04040f / #2a1a55 / #ff9a4c), fog #0c0a16, sun #ffb08a 1.25, hemi #7a5ab0 1.35, ambient 0.3 |

Verified by driving each level continuously from the start of the run (no teleporting), measured on the deployed build:
L2 at 1,400 m frame mean 14.8 (was a cream daylight sky); L3 at 3,600 m 30.5; L4 at 5,400 m 11.7; L5 at 9,200 m 20.4.

OPEN: L5 (glass) still does not read as towers. The module's backdrop slabs sit right against the road, so at night the frame is a large violet wall with the neon road in front of it. Lifting its lights (sun 0.8 -> 1.25, hemi 0.8 -> 1.35) did not change that. This is geometry placement in the glass module, not an env value.

## 02:11-02:26 orientation + outline (preview only, not pushed)

- Travel direction is -Z, from the code and measured: placeCamera puts the camera at
  sample(S.s - CC.followDistance) and the player advances along +s. At 120 m on L1:
  camera z -114.81, rider z -120.01, view dir z -0.99.
- `rigRoot.rotation.y = Math.PI` at load was wrong. This model is authored facing -Z
  (character sheet: yaw 0 = camera on the -Z side = its front). Set to 0 on the live
  stock-rider rig and on the man.glb fallback. Verified by bone positions: headfront
  0.07 m ahead of head centre, toes 0.28 m ahead of the ankle, hands 0.10/0.50 m
  behind the chest plane.
- Screen-space red outline now draws. Two causes of the earlier failures:
  1. ShaderPass clones its uniform map and that clone drops render-target textures, so
     tMask was null. Re-attach `outlinePass.uniforms.tMask.value = olRT.texture` after
     the pass is built.
  2. All the "0 pixel" mask probes ran in the pre-run state where the runner sits at
     the world origin under the camera, outside the frustum. Draw was happening
     (1 call, 117,334 tris). Always probe a live run.
- Mask is now half the CANVAS (was half the CSS box = a quarter of the canvas), and the
  pass samples one ring at a fixed radius, so the band is the ring width and can only
  land where the mask is empty (no interior red).
- Measured: mask 6,730 px @12 m, 7,435 px @600 m; red line pixels 12,371 / 12,438;
  horizontal chord median 8 device px at both distances (p90 11 vs 12); 0 console errors.
- Known gaps: line ~3 CSS px vs the 2.4 target, and visible stair-stepping at 3x zoom
  (mask resolution). Fresnel gain 0, back-face shell off.

## 02:31-02:34 rim rebuilt as light (not a border), preview only

Order of work, from the parent's read of the frame ("hard-edged marker pen"):
- mask now drawn at the canvas' own resolution (585x1266 at 390x844 @1.5) instead of a quarter of it.
  `maskSize()` = innerWidth/Height * renderer.getPixelRatio(). Staircase gone.
- the mask material (olMat, a MeshBasicMaterial with onBeforeCompile) writes
  vec4(1.0, pow(1-|dot(N,V)|, 3.2), 0, 1): R = binary silhouette, G = fresnel term.
- blurMask() does a separable gaussian (5-tap x2, half-res halo RT pair) carrying R and G.
- outlinePass (after bloom) composite:
    band  = exp(-((bR-0.5)/0.13)^2)                     thin ring on the silhouette
    core  = band * (0.45 + 0.55*clamp(gs*1.6,0,1)) * uCore(0.95)
    halo  = pow(bG, 2.2) * uHalo(0.46)
    c.rgb = mix(c.rgb, uCol, core) + uCol*halo          bright core, additive glow
- measured at 12 m and 600 m: saturated core median 2 device px, p90 3 (identical at both
  distances, ~1.3 CSS px saturated, ~2 CSS px with shoulders). Edge profile at 600 m:
  225, 211, 184, 151, 125, 112 over 5 device px (was 229,209,177,143,113,99 then a stop).
- 0 console errors, all six levels build and run.
- Remaining vs the reference art: his rim is hotter/softer, and he has a red pool on the ground
  under the runner that this build deliberately does not have (character sheet: no ground light).

## 02:19 ground-red and interior-line follow-ups

- Coin spark: `Fx.spark()` is defined but has ZERO call sites. Collecting a coin only does
  S.coins++ and Audio.coin(). The 01:24 ground blob cause is gone, not moved.
  Remaining player-position effects: Fx.dust (landing, 0xffd9a8) and Fx.burst (death only).
- redPool mesh: still in scene, visible=false, never switched on. riderShadow.visible=false
  forced every frame (line ~1706).
- Ground measured under the shoes (band +6..+46 px): 12 m mean RGB 10/19/23 maxR 10
  (blue dominant); 600 m 7.4/5.0/5.0 maxR 9 (red +2.4 levels, effectively black).
  Residual = the rim's own outer edge at the shoe silhouette, ~3 device px, no light source.
- Interior waist line: real garment edge (jumper hem) lit by the fresnel-sourced halo.
  Halo is now `pow(bG,2.6) * pow(band,0.6) * uHalo` (tied to the silhouette band, not the raw
  fresnel). Fainter but STILL VISIBLE at 12 m. Next step if it must go: drop the
  fresnel-sourced halo entirely, or check the hem for a normal seam.
- Open: parent asked for the ground under the runner to be black at close and far range.
  Current numbers above; clipping the rim at the shoe-ground contact would cut the shoe outline.

## 02:31 lethality centralised (the rule, in one place)
Seven passes put cars on the road (pattern, pair, density filler, gap fill, lead-in, per-lane top-up, density floor)
and only the first two drew a red twin, so measured runs had 16 cars and 0-2 red ones. Now:
- `RED_P(s)` = .14 + .055*levelAt(s); `hash01(x)`; `carAt(v, s, salt)` = OB.make(v, red-drawn-from-a-hash-of-s).
  A hash, not the chunk RNG, so adding cars to a fill pass cannot shift the track's one-draw-per-decision stream.
- Every one of the seven sites builds through carAt and sets `lethal: !!m.userData.lethal`.
- The variety pass clears `e.lethal = false` when it turns a block into a pit / elec / mover / bar, and the
  first-20% normalisation sets the flag from the car it builds. Without that, a red car converted into a pit
  stayed lethal and an invisible pit could kill.
- The two scripted opening cars (s=50 start block, s=95 lead-in) are `OB.make(2,false)` + `lethal:false`: no
  lethal car inside the 60 m launch / teaching window.
Audit (six levels, 2000 m each): red cars == lethal cars, 0 mismatches either way; shares 13/18/22/18/33/33%.
Contact proof: red death verified L3-L6; ordinary twin = one heart + run continues L1, L4, L5, L6.

## Harness traps found (do not repeat)
1. A boost pickup collected during the approach sets `S.invul=.2` every frame -> the subject is invulnerable.
   Clear `S.pu` and `S.boostT` every frame while proving contact.
2. Obstacles are culled/rebuilt as the run advances, so a target recorded during a seek is often no longer live.
   Choose the target from `g.entities()` AFTER positioning, not from the seek map.
3. Setting `S.x` alone does nothing: `S.x` is recomputed each frame from `S.lane`. Set `S.lane`, `S.lx0`, `S.lt=9`.

## QUEUE as of 02:42 (main's order, do not reorder without main)
1. FRAME LIGHTING PASS (main 02:42, measured by the art pass): the frame is lit where it should be black and the
   only neon has no glow. Invert that.
   - sky: black, no stars, no light beams (sky shader at src/main.js ~86-113, plus the mid parallax skyline ~117)
   - road: matte black, no bright wash (measured mean 0.154, peak 0.986) - roadMat ~235, ROAD_TINT ~259
   - sidewalk: matte black (measured mean 0.078, RGB 0.04/0.09/0.12)
   - lamps + halos below the player in brightness (brightest pixel in frame is a lamp at 0.986, halo 0.843)
   - edge lines: the only real neon, currently NO falloff and down to 0.06/0.10 by the near end - give them the
     graduated bloom and hold it along the whole visible length
   Prove with: mean luminance per region, lamp peak vs player rim peak, edge-line profile sampled at 5 points along
   the visible road.
2. Player contrast on L5 (body goes to zero at 69 m and 169 m, only the rim survives): rim must hold a minimum
   contrast against the local background, not a fixed emissive. Prove on L5 69/169 m with pixel values + other five.
3. Resume "كمّل · L6" opens at 12028 m on a death screen. Check resume on all six.
4. Floating feet on L1 41 m + red glow pool under/behind the player (owner said no light under his feet 01:12/01:14).
5. Landscape: lock to portrait (he plays portrait) - rotating now gives a 232 px strip, streaks over the bars, level
   select cut off.
6. Menu level buttons 39x33 px at the bottom edge - make them thumb-size and lift them.
7. 600 m pickup measurement (blocked on generated pickups not surviving a reposition: place them with window.__makePU).
8. Retune + multi-rhythm requirement: HELD until the reviewer's per-level pass windows/death clusters arrive.

## Done this run
- Coin flight: chest 1.32 m (was 1.05 = hip), beads 3 frames apart and smaller (were per-frame, drawn through each
  other), credit on arrival.
- Level splash 2.6 s -> 1.7 s (full opacity to 0.94 s).
- Lethality centralised + proven 6 red deaths / 6 ordinary heart losses.
- Probe hooks in the bundle: window.__coinGeo/__coinMat/__makePU/__puColors (test only).
- Capture rule: NEVER render a report frame with window.__g.render() - it is renderer.render and skips the composer
  (no rim, no bloom, no grade). Use the real loop (load without ?test=1) or composer.render().
