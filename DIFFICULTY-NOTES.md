# Difficulty curve + speed: measured state, 02:22

## Structure
- No finish line exists. Levels are bands of one endless track: LVSTART = 0/1000/2500/5000/8000/12000.
  Past 12000 the generator keeps going. Nothing marks a level complete.
- Hany's own earlier answer: «صح اللعب بلا نهايه» (the game has no end). Parent's brief now wants
  every level to end -> conflict, escalated, his call, nothing built either way.

## Hazards measured from the running generator (entity list, coin+pu excluded)
| L | band m | hz/100m | types | top m/s | tightest gap | warning s | passive survival |
| 1 | 0-1000 | 2.50 | block10 bar6 pit5 elec4 | 29.0 | 42 | 1.448 | 498 |
| 2 | 1000-2500 | 3.33 | +wall1 bar15 block23 pit6 elec5 | 35.5 | 34 | 0.958 | 510 |
| 3 | 2500-5000 | 3.45 | +mover3 bar24 block21 pit10 elec9 wall2 | 43.0 | 30 | 0.698 | 1042 |
| 4 | 5000-8000 | 3.10 | bar22 block22 pit7 elec9 wall2 | 51.5 | 28 | 0.544 | 1193 |
| 5 | 8000-12000 | 2.85 | bar31 block16 pit5 wall5 | 62.0 | 31 | 0.500 | 612 |
| 6 | 12000+ | 2.80 | bar35 block14 pit3 wall4 | 72.5 | 36 | 0.497 | 498 |
- New hazard: L1 introduces four at once, L2 wall, L3 mover, L4/L5/L6 nothing new.
- Density is NOT monotonic: rises to L3 (3.45) then falls. L4 densest, L5/L6 emptier than L2.
- Gap floor = top x (reactionMin + 0.115 s); reactionMin ramps 0.55 s (L1) -> 0.35 s (L6).
  At 72.5 m/s the tightest fair gap is 33.7 m = 2.96 hazards/100 m, so density is physically capped
  at the top and cannot keep rising with speed.

## Speed ramp measured (60 Hz step, per level)
Start speed = 0.70 x top = 20.3/24.8/30.1/36.1/43.4/50.8. Time to top 1.97 s at every level,
covering 60/74/90/108/129/151 m. ACCEL = 0.15 x top = 4.35/5.33/6.45/7.73/9.30/10.88 m/s^2.
Sonic reference: 6 px/frame top, 0.046875 accel -> 128 frames = 2.13 s from standstill; accel rule
top/2.13 = 13.62/16.67/20.19/24.18/29.11/34.04 m/s^2 (3.1x current at every level).
No deceleration exists: speed is distance-driven (speedAt(d)), no input slows the runner.
Options put to parent: A) densities 2.4/2.9/3.3/3.6/3.2/2.9 + combination ramp, or
B) tops 29/34/40/47/54/62 with densities 2.4/2.8/3.2/3.6/4.0/4.4 and flat 0.55 s warning.

## Frozen by parent
- No rim / character / visual work while config changes are in play.
- Rim on the current mesh is frozen; waist hem line is a real garment edge, to be settled against
  the re-skinned model (rim on silhouette, garment lines clearly lower, report measured difference).
- 12 m garment-readability experiment: frames captured (fill2-A..E in /downloads) but NOT measured
  or reported yet. Parked at parent's instruction.

## 02:23 gap table applied (working build only, NOT uploaded)
GAP now [[71.0,53.2,42.6],[57.0,42.8,34.2],[50.9,38.2,30.6],[51.0,38.3,34.1],[56.4,42.3,40.8],[70.4,52.8,52.8]]
(calibrated down from the 0.70/0.99/1.29/1.49/1.61/1.67 per-second targets because the generator
places more than one obstacle per gap).

Measured after the change:
- hz/s 0.72 / 1.11 / 1.35 / 1.44 / 1.77 / 2.03  (monotonic; L5/L6 overshoot because a second
  placement pass - deliberate pairs from L3 + gap fill in the last fifth - ignores the gap table.
  L5/L6 per-100m counts did not change at all when the gaps widened.)
- tightest spacing and warning: 18.4/0.633, 22.2/0.625, 14.3/0.332, 19.5/0.379, 30.5/0.492, 32.4/0.447 s
  -> the 0.60 s fairness floor is broken at L3, L4, L5, L6 today.
- passive survival 552 / 587 / 758 / 882 / 370 / 371 (L4 most survivable).
- acceleration NOT applied yet: 0.469 x top = 13.62/16.67/20.19/24.18/29.11/34.04 vs current
  4.35/5.33/6.45/7.73/9.30/10.88. Launch change also pending: L1 from standstill, later levels ramp
  from the previous level's top over 2.13 s, and L1's opening must stay clear for the 60 m launch
  (first hazard can currently arrive at 44 m).
- Teaching order NOT changed: L1 still introduces block/bar/pit/elec at once; L2 wall; L3 mover;
  L4-L6 nothing new. Target order: L1 block only, L2 bar, L3 wall, L4 pit+elec and pairs begin,
  L5 mover in combination, L6 all combinations.
- Awaiting parent's word on (1) clamping the pair pass to 0.60 s spacing, (2) applying the
  acceleration + launch change.
Harnesses: lvls.mjs (hz/100m, spacing, warnings, types), pas2.mjs (passive survival), spd.mjs
(measured speed ramp), gate6.mjs (six levels, console errors).

## 02:25 RED LETHALITY - the real defect (not the reviewer's version)
- Collision code (src/main.js ~1666): `isRed = hx.r>0.55 && hx.g<0.34 && hx.b<0.34` then
  `if (isRed) { crash(e); break; }` - red ENDS THE RUN, it does not skip. Reviewer read the branch
  backwards. The predicate is Hany's rule from 01:44.
- Real bug: it reads `e.m.material.color` (ROOT mesh). The neon cars are Groups (body/glass/wheels/
  lamps as children), so e.m.material is undefined -> isRed always false -> NO CAR OF ANY COLOUR CAN
  KILL. Only single-mesh hazards with a red material can (wall segments, mkHaz(0xff2a2a)).
- Measured by steering into a red-trimmed car on each level: hits 1,1,1,2,1,1, zero instant deaths.
  Car root body colour is 141821; the red is a child lamp/trim 0xff2a2a.
- Also true: shield absorbs a red car; boost grants invulnerability. Those are the only states where
  red cannot hurt.
- FIX NOT APPLIED (waiting on go). Plan: set `e.lethal` at every hazard BUILD site from the model's
  own body/trim colour, then at collision `if (e.lethal) { crash(e); break; } else { one heart }`.
  Identity-based; player rim and death burst never enter the entity list so they cannot be tested.
  Then prove with a death-by-red-car run per level + frames.

## Edits currently in the working build (NOT uploaded)
- GAP calibrated table, ACCEL = 0.469 x top, teaching order by level (byLevel), pair spacing floor
  0.60 s with a free lane between pair members, start gate raised to 62 m.
- These are UNVERIFIED: the run ended before the re-measure. Next run must run lvls.mjs, pas2.mjs,
  spd.mjs, gate6.mjs and check for regressions before reporting.

## 02:26 lethal flag: wired, builds, NOT proven
- Added m.neonR, OB.make(v, red) recolours the car outline to red and sets G.userData.lethal.
- Generator: redP = 0.14 + 0.055*L, entity carries `lethal`, collision is now
  `if (e.lethal) { crash(e); break; }` with NO colour test. Walls explicitly lethal:false.
- Build succeeded after fixing an unbalanced brace at the collision block (my error).
- PROOF FAILED: lethal.mjs found no entity with lethal=true on any level. Either the flag does not
  reach the entities or the probe is wrong. DEBUG FIRST next run: check e.lethal on a freshly built
  block in-page, then check OB.make is the call site used by the chunk generator for blocks.
- Negative case verified in the same run: non-lethal block in the same lane -> hits 1, run continues.

## Power-ups as they exist (for the 20 s power-up scoping answer)
- shield: S.pu.shield=12 s, consumed on first hit, 1 s invul after, absorbs a lethal red too
  (shield branch runs before the lethality test). Visual: faint additive bubble.
- speed: 8 s, speed target x1.15, score x1.5.
- magnet: 8 s, 6 m radius.
- boost: S.boostT=3 s, speed target x1.4 (x1.15 in L5/L6), sets S.invul=.2 every frame so nothing
  can hit him including red; steering normal; FOV widens.
- No duration bars anywhere; #pus corner text line only. All timers coexist.

## 02:27 power-up visuals (scoping only, nothing built)
- Owner: no aura/halo. The rim itself changes colour during the power-up and returns to red.
- Implementation: outlinePass.uniforms.uCol is the only place the colour lives; mask is white. Hard
  switch = assign on start, assign red on end. No fade, no second material.
- Palette constraints: gold = coins + the yellow slide reward (reward language), cyan = road edges,
  violet = sports car outline, amber = slide bar, red = player + death. Recommendation: white-hot
  rim (0xeaf6ff / white) as the power-up colour.
- Bar: must be DOM (3D bar is 2 px at 600 m). ~10 lines + CSS, project the head to screen each frame,
  fixed min size, countdown width, hide on death. Verify on the phone viewport at 600 m.

## 02:27 power-up FINAL SPEC (from main, to build after lethality + retune)
- Duration 10 s. Speed = level top x 1.25, no L5/L6 special cap. Rim switches HARD to white-hot
  (0xeaf6ff) for the duration, snaps back to red at the end. No aura/bubble/particles/bloom.
- Red stays lethal: the skip becomes `if (!e.lethal) continue;` style exemption, so the power-up
  carries him through everything except a red car.
- DOM bar above the player's head, projected from the head each frame, fixed minimum readable size,
  driven by the same timer, hidden on death. Verify on the phone viewport at 600 m.
- No corner text line for this one.

## My recommendation on shield/boost (sent, awaiting owner's call)
1. Shield must NOT absorb a lethal hazard - red goes through it, keeping the one rule true everywhere.
2. Retire boost: superseded by the new power-up (same slot, 10 s, 1.25x, no aura). Its invulnerability
   is what made red harmless.
3. Keep magnet and speed pickups unchanged.
Exposure today: 3 mistakes + shield = 4 (one of which can be red) + boost = free pass; too much.
