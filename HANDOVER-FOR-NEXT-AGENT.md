# LOCKER RUN — handover for a fresh agent
Written 2026-12-08 14:56 EET by the outgoing build agent (task: "LOCKER RUN build continuation").
Read this whole file before touching anything. It replaces the need to read the previous agent's transcript.

---

## 1. What this is and who it is for

LOCKER RUN is a neon endless runner for **Hany Hanmdy** (timezone Africa/Cairo, phone +201559503661, plays on his phone at 384-412 px wide). He rejected the build at 11:14 on 8 Dec: the player left the road on curves, the city read as floating white slabs, the road was empty between the kerbs. The rebuild has been going all day.

Two people are above you: **Main** (agent-01M844KCE9YHX1D3RY62M4GDKV) owns the conversation with Hany and all judgement calls. You report to Main, not to Hany. Hany's verdict on the current bundle is the open question; Main delivered it at 14:55 with a voice note and the staging link.

Hany's own working rule, from his WhatsApp at 11:18: «اعملي وارفعي» (build and publish without showing me first), «وابقي تعالي بالنتيجة» (do not come back with pieces, come back with the finished result). In practice: publish each finished area to staging as it lands, and report to Main in whole results with frames.

---

## 2. Where everything lives

| Thing | Path / URL |
| --- | --- |
| Build tree (source of truth) | `/downloads/lr-work` (vite project, `src/main.js` is the game) |
| Push clone (GitHub) | `/tmp/lr-push` — push with `GIT_ASKPASS=/tmp/askpass.sh git push origin HEAD:main` |
| Live page | https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/staging.html |
| Current bundle | **`main-eijBfyqb.js`** (build tag 12081335-ke, 15:36). Previous: main-NiRcUFCx.js, main-BWXcROEz.js (first credit build), main-C21WIhFd.js (the build Hany was shown at 14:55), main-yEMzEluy.js, main-C2_pDe4r.js |
| Source branch | `src-2026-12-08` on the same GitHub repo |
| Frames and screenshots | `/downloads/shots/` |
| The long log of every measurement | `/downloads/lr-work/HANDOVER.md` (this file is the summary; that one is the raw record) |
| Mockup spec (Hany approved these) | `/downloads/locker-run-neon-scene-d330988c.png`, `/downloads/locker-run-neon-style-direction-cb4d68ab.png` |

---

## 3. Build and deploy, exactly

```bash
cd /downloads/lr-work
npx vite build --outDir dist --emptyOutDir     # READ THE OUTPUT: it must say "✓ built in"
```

**RULE, learned the hard way today: read the build line, not the exit code.** A failed build still leaves the previous `dist/` in place, so the next commands push the old bundle, the bundle name never changes, and the deploy looks successful. This cost a full review cycle (a reviewer counted cones that had already been deleted). Check for `✓ built in` AND that the bundle hash actually changed.

**The module script tags are injected by a vite plugin now** (`cityModuleTags` in `vite.config.mjs`, added 8 Dec after rebuilds kept dropping them). It appends every `.js` in `public/assets/` right after the game module tag, so a build cannot lose them; verify with `grep -o 'assets/[a-z0-9.-]*\.js' dist/index.html`. If a plugin-less build ever appears, the old manual insertion was:

```python
p='dist/index.html'; s=open(p).read(); a='  <script src="assets/neon-edges-2026-12-08.js"></script>'
if 'rain-2026-12-08.js' not in s:
    s=s.replace(a, a+'\n  <script src="assets/rain-2026-12-08.js"></script>\n  <script src="assets/road-wet.js"></script>',1)
open(p,'w').write(s)
```

The four modules are `city-2026-12-08.js`, `neon-edges-2026-12-08.js`, `rain-2026-12-08.js`, `road-wet.js`. They live in `public/assets/` **and** are mirrored in `dist/assets/`. If you edit one in `public/assets/`, you must copy it into `dist/assets/` before pushing, or the page keeps the old module:

```bash
cp public/assets/city-2026-12-08.js dist/assets/city-2026-12-08.js   # same for the others you touched
```

Then:

```bash
cp dist/index.html /tmp/lr-push/staging.html
cp dist/assets/*.js /tmp/lr-push/assets/
cd /tmp/lr-push
GIT_ASKPASS=/tmp/askpass.sh git add -f staging.html assets/    # -f because a new bundle must be added explicitly
GIT_ASKPASS=/tmp/askpass.sh git -c user.email=agent@local -c user.name=agent commit -m "…"
GIT_ASKPASS=/tmp/askpass.sh git push origin HEAD:main
```

GitHub Pages lags **40-90 s**. Poll the bundle by name until it returns 200 before you shoot anything:

```bash
curl -s -o /dev/null -w '%{http_code}' https://hanyhamdy802-cmyk.github.io/locker-run-neon-preview/assets/<bundle>.js
```

Source branch, after committing in the build tree:

```bash
cd /tmp/lr-push && git fetch /downloads/lr-work src-2026-12-08:src-2026-12-08 && GIT_ASKPASS=/tmp/askpass.sh git push origin src-2026-12-08
```

---

## 4. How to look at the game (harnesses)

- `/tmp/shot.sh <s> <tag> [url]` — kills and restarts headless Chrome, then runs `ride4.mjs` to render the chase camera at distance `s`. Output `/downloads/shots/<tag>-1-<s>.jpg`.
- **Chrome must be restarted before every puppeteer run**: `bash /tmp/chromeup.sh` (starts it and leaves it up). Never `pkill -f "user-data-dir=/tmp/cp"` — it kills your shell. The PID is in `/tmp/chrome.pid`.
- Chrome dies when the bash call that started it ends, so **start Chrome in the same bash call as the probe**: `bash /tmp/chromeup.sh >/dev/null 2>&1; timeout 100 node probe_x.mjs`.
- Every frame shown to anyone must come from the composer: `window.__silhouetteMask(); window.__dbg.composer.render();` then read the canvas. `__g.render()` has no rim, bloom or grade.
- Canvas readback only works in the **same tick** as the render. A delayed readback returns an empty buffer (all zeros). That cost an hour today.
- Useful debug hooks already in the build: `window.__g` (scene, S, advance(s), speedAt(s), riderShadow, RENDERER), `window.__dbg.renderer/composer`, `window.__ents()` (live entities), `window.__pairLog` (set it to `[]` before a run to log every pair's lethal decision), `window.__kinds`, `window.__startLevel(L)`.
- Probes written today, all in `/downloads/lr-work`: `probe_pairs.mjs` (pair census), `probe_census3.mjs` (hazard rate per level), `probe_pass.mjs` (lane-block census), `probe_sets5.mjs` (dim one city set at a time and measure), `probe_strip.mjs` (live-play frame), `probe_hud2.mjs` (HUD vs state), `probe_cone.mjs` (cone count), `probe_facade.mjs`, `probe_l1b.mjs`, `probe_clip.mjs` (CDP screencast).
- Starting the game in a probe needs a **real pointer tap**: `pg.mouse.click(x, y)` on the centre of `#start` (206, 457 at 412x915). A programmatic `element.click()` does not start the run.
- The UI ids: `start`, `pbtn`, `resume`, `bHow`, `bSet`, `bCred`, `bPriv`, `bLang`, `hud`, `dist` (score), `meters` (metres into the level), `lvl`, `spd`, `hits`, `coins`, `build`.

---

## 5. Hany's rules — these are not negotiable and are not mine to reinterpret

1. **No light under his feet, no aura or halo on the player.** A hard-edged pool or band under the player is worse than no grounding.
2. **Red FF2238 is the only lethal colour.** Every car has an ordinary family-colour version and a red lethal twin of identical shape. Shape says nothing about danger; colour says everything.
3. **Obstacles must read as real cars** — his words: «مش انا قولت عربيات» (didn't I say cars). No primitives, no cones, no barriers, no stubs.
4. **No shadows anywhere.**
5. **Sidewalk and road matte black**; the wet look comes from light lying on the asphalt, not from a shiny slab.
6. **Calm continuous neon lines.** Nothing that flickers or strobes.
7. **No brand name, badge, crest, emblem, lettering or plate** in the game. The car sheets name makers only so we can find the shape.
8. **Yellow is reserved for the special car.** No family colour may read as gold or yellow on a wet road.
9. He wants the finished result, not the steps. He checks the work himself on his phone. **A still cannot prove motion.**
10. He has been burned by mockups before, so anything that looks staged is worthless to him.

## 6. Main's standing decisions and the reasoning behind them

- **Do not touch the bloom numbers** (threshold .78, strength .55, radius .28). Anything above the gate blooms. When something clips, **drop the value, never raise the gate.** `.78` is the number that matters: every emitter must peak under it.
- **Do not change difficulty or scenario.** Density peaks at L3 and is 24% lower by L6, and the lethal share rising 15→36% across levels, are by design and Hany's call.
- **Do not touch the city module** unless a frame proves a defect in it. (A frame did prove one today: see §7.)
- **The pair rule**: a pair carries exactly one red car. Decided once, from the first car's single roll: the second car is the red twin exactly when the first was not. Main's words for Hany: "in a pair the red one is never the one you met first".
- **The hit box** is body-matched laterally, with 12 cm of padding at each end. It was 35 cm and that punished clean gaps.
- **Every block spawn goes through the car deck.** No exceptions, no keep-it-for-variety.
- **An empty chunk is an empty stretch of road.** A breather beats a cone you can drive through.
- **Publish rule** (Hany's own, 11:18 and 02:32): build and publish each finished area to staging without showing him first, one area at a time, each upload better than what it replaced.
- Frames must be cropped on the claim, and Main will correct a wrong diagnosis — he has been right every time it happened.

---

## 7. State of the build, with every measured number and how it was got

**Current bundle `main-eijBfyqb.js`.** Everything below was measured on a build of that day, mostly on the bundle Hany was shown (`main-C21WIhFd.js`) or the one before it (`main-yEMzEluy.js`). Changes after that delivery: the city-strips colour, and the Meshy / CC BY 4.0 attribution line (see §7a).

### Look
- **Road**: matte black asphalt with blue light lying on it, uneven, brighter toward the kerbs. `ROAD_EMIS` is a cool `0x141a24` on all six levels (it was all zeros, so the road had no unlit base at all), `ROAD_TINT` `0x0a0a0b`, roughness .98, metalness 0. `road-wet` module draws streaks: `peak .62`, `fadeNear 3.5`, `fadeFull 12.0`, kerb colour `[.16,.95,1]`.
  - Measured: road band mean 6.06 → 22.12 and lit pixels 8.4% → 81.5% at s=330 after the base emissive and the streak peak went in.
  - The amber flood under the player was **road-wet reflecting warm emitters**; road pixel (84,59,3) warm at 13:44 → (1,1,1) at 13:47 when road-wet's fixed build was merged. The 17 `#ff6a00` strip meshes at emissive .9 were a red herring for that symptom; they are now `0xb0763a` at .2 as a paint marking, which is correct but was not the fix.
- **City**: the white mass on the right of the live-play frame was **`city-strips`** — an InstancedMesh of vertical neon strips, `MeshBasicMaterial` colour `0xffffff`, `toneMapped: true`, no texture, per-instance colour multiplying it. White at 1.0 against the .78 gate, so it clipped.
  - Found by dimming each of the 21 `city-*` sets one at a time to .45 and re-rendering the same frame: only city-strips moved (region mean 120.6 / 13.65% white → 86.5 / 7.69%).
  - **Fix in place: `stripMat` colour `0xffffff` → `0x737373`** in `public/assets/city-2026-12-08.js` (line ~536). Live-play right-hand region: mean 132.5 / 19.42% white → 61.8 / 0.69%.
  - **Do not raise it back toward white.** Anything at or above 1.0 against a .78 gate turns a building face into a white hole. If it needs to be brighter, raise it a little at a time and re-measure the region (250,120)-(412,600) for `min(r,g,b) > 200`.
  - Reverted earlier and NOT the cause: sky sun disc (1.3→.62), sky halo (.65→.42), tower window glow `WIN_GLOW` L1 (1.3→.74), facade tint clamp (.74 then .45). All are back at their accepted values.
- **Level brightness ladder** (frame means at level starts): L1 67.6, L2 17.0, L3 11.1, L4 14.2, L5 38.3. L1 and L5 are the bright ones, L2-L4 sit together. Main ruled this is Hany's palette and it stays.
- **Player**: red outline `uCore .16 / uHalo .26`, applied through `applyTheme`, which **rewrites these values at every level start** — an edit that looks like a no-op is usually being overwritten at runtime. Measure the runtime value before concluding a fix failed.
- **Rain**: accepted. Fine streaks over the road, road max luminance unchanged.

### Spawner
- **Pair rule**: `src/main.js` has `let firstCarLethal = false` above the pattern branches, set at each of the five spawn sites (`firstCarLethal = !!e.lethal;`), and the pair branch uses `const rr2 = !firstCarLethal;`. Never read the flag back off the entity array — that was the first version and Main called it out as fragile.
  - Census over 26 km, measured at the spawn site via `window.__pairLog`: **94 pairs, 94 consistent, 0 inconsistent.** Red first in 32, red second in 62 (34%, which matches the lethal probability at L3-L6). By branch: block 8 red of 24, bar 14 of 28, wall 5 of 12, pit 5 of 13, mover 0 of 17 (mover is hard-coded non-lethal, so a pair behind a mover always gets the red second car).
- **No primitives**: the 16% `OB.make(1,false)` sign branch is gone; the empty-chunk cone stub is gone entirely (`coneGeo` now has no call site). Verified: **0 cones in 10,002 m of play, 235 obstacles**, on bundle `main-C2_pDe4r.js`.
- **Hit padding**: `.35` → `.12` at each end (`src/main.js` line ~1954). Lateral test untouched.
- **Dodgeability**: 0 of 6,958 obstacle bands had all three lanes occupied, L1-L5, measured geometrically. This is the number to quote when Hany asks whether it is possible.
- **Hazard rate per second** (13 km run, bucketed by level): 0.64 / 0.80 / 1.17 / 1.13 / 1.49 / 1.80 against the calibrated 0.70 / 0.99 / 1.29 / 1.49 / 1.61 / 1.67. L6's sample was only 14 s, so treat the spread as noise. The primitive removal cannot move the rate: it keeps every spawn position.

### Licensing credit (added 15:24, after the build was otherwise frozen)
The player character is Meshy Free-plan output, which is CC BY 4.0, and credit is a condition of sharing it modified. The attribution now sits in exactly two places, both out of the way of play:
- `#meshy` on the start screen, under the menu and the level chips, 10.3 px at 412 wide, opacity .5, same type as the build id.
- `#meshy2` at the bottom of the settings panel, above رجوع, 11.6 px, opacity .6. Shown by `ui.settings()` and hidden by `ui.panel()`, so How to Play, Credits and Privacy do not show it.

Both live in `index.html` as static markup, with the URLs as links styled to inherit the line's colour. Verified in frames at 360x640, 384x832 and 412x915: in view, above the back button, no panel scroll, zero JS errors. Do not move it onto the HUD or into the gameplay frame, and do not delete it: the licence requires the attribution to be visible. `LICENSES.md` carries the same attribution and a CC BY 4.0 section, and the Credits panel names Meshy and the licence in both languages; the panel links are cyan (`.pbody a`), because default link blue was invisible on the dark panel.

### UI
- HUD matches live state at two points. s=384 → L1, 29.0 m/s, 3 lives, 0 coins, score 384, 384 m. s=8202 → L5, 62.0 m/s, 3 lives, 40 coins, score 601, 201 m (= 8202 − 8001, metres into the level). The two distance fields are **score** and **metres into the level**, not metres total.
- Customer and admin pass: start screen, play, pause/resume, settings panel (RTL, sound / music / vibration / quality / difficulty / auto + رجوع). Nothing clipped, no console errors.

---

## 8. Traps that will cost you a day if you do not know them

1. **`bake()`** merges every child mesh per material into position/normal/uv only. It silently drops per-vertex colour and eats InstancedMesh. If something is built but never drawn, look here first.
2. **`applyTheme` rewrites** road emissive, tint, window glow and the outline pass values at every level start.
3. **The bloom gate is .78.** Additive or above-gate values turn asphalt teal or a facade white.
4. **The module script tags are not in the template** — see §3.
5. **A failed build leaves the old dist in place.** Read the build line.
6. **Pages lags 40-90 s.** Poll the bundle name.
7. **Canvas readback must be in the same tick as the render.**
8. **Chrome dies with the bash call.** Start it inside the same call as the probe.
9. **`element.click()` does not start the game**; use a real pointer tap.
10. **Re-measuring with a different number of composer renders changes bloom accumulation.** Compare before/after inside one page session, or the numbers lie. This produced two wrong numbers today.

---

## 9. What is unverified, and the honest limits of what Main told Hany

- **No moving clip was ever captured.** Main delivered the build at 14:55 on frames only. Every claim he made to Hany rests on still frames that were looked at, not on a play-through that was watched. A screencast was captured (471 frames, 18 s, level 3, 7 pairs in the window, `/downloads/shots/clip/`) but **libx264 in this environment is broken** ("Generic error in an external library", every preset and pix_fmt), so no H.264 file was produced. An MPEG-4 Part 2 file exists at `/downloads/shots/locker-run-clip.mp4` (412x915, 18.1 s, 2.0 MB) but iOS will not reliably play MPEG-4 Part 2; a VP9 webm was not attempted. If you want a clip, encode with a working encoder or an external service.
- **The clip that exists was not visually verified** beyond a four-frame contact sheet at 1/5/10/15 s (`/downloads/shots/clip-sheet.jpg`).
- **L6** was covered by the independent reviewer (zero JS errors over 2,000 m) and by a 12.6 km run of mine, not by a human playing it.
- **Hany's verdict is unknown.** He has the link and a voice note as of 14:55. Everything after that depends on what he says.

---

## 10. If you pick this up, the order I would work in

1. Read this file and `HANDOVER.md` (the raw log). Check the live bundle name before assuming anything.
2. Confirm staging serves the bundle you think it does: `curl -s .../staging.html | grep -o 'assets/main-[^"]*'`.
3. If Hany has replied, Main will tell you what he wants. Do not pre-empt it.
4. The clip is the only known gap. Everything else on the freeze list is done and measured.
5. If you change a look value: one set at a time, measure the same region before and after in the same page session, and revert anything that does not move the number. Five of today's changes were reverted for exactly that reason, and that is the correct outcome, not a failure.
