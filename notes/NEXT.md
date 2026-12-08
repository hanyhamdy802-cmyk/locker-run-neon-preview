# NEXT (order set by main at 07:16)

1. glTF import pipeline for the Mixamo character (arrives as .glb):
   - GLTFLoader + SkeletonUtils.clone for instances
   - AnimationMixer with retargeting helper (map Mixamo bone names to the game rig)
   - colour spec module: brand hex from the live store CSS (orange #f97316 / #c2410c, black #0c0c0d, greys #17171a..#3a3a40, cream #f2efe9/#c9c3b9, gold #e8b877/#fbbf24, red #ff4040, green #28c76f)
2. Skateboard model in primitives: deck + 2 trucks + 4 wheels + grip tape, LOCKER colours, hazard stripes.
   Keep the collision box of the old scooter (physics unchanged). Render a studio still and send it to main.
3. Rider on the board: side stance (one foot back, one forward), not seated.
4. Re-run contrast (contrastTests) and performance (performanceTests, LOW..ULTRA) on the new look.
5. Clips LAST, on the final look, once.

Current state: master at a5d0201 (report) on top of af79534 (gantry merge fix).
LOW six levels all PASS on af79534. Report HTML: /downloads/LOCKER-RUN-V6-REPORT.html
Studio scene: studio/studio.js (?v=1 rider proposal), studio/char.js (?f=Name&tint=1 FBX test), server on 8098 for ~/v6.
## 2026-12-06 07:49 (run end) — state after 3710583
- Shipped: Mixamo rider on board (c0a2968), per-level props merged per chunk (d1122b5), perf harness now measures obstacles in play (d1122b5), speed table raised so L1 tops at 16 m/s (3710583).
- LOW in-play numbers (d1122b5): L1 112/43,282/3,819 ms, L2 120/57,960/3,680, L3 115/55,200/3,842, L4 137/58,824/3,651, L5 87/57,984/3,745, L6 111/59,252/3,728. L4 has only 13 calls of headroom: merge before adding anything to L4.
- Open: full-spec test runs (10,000 track chains ~15 min, 100 gameplay rounds ~72 min) must be split into resumable parts; jump read-time check at 16 m/s; obstacle variety per location; difficulty curve; contrast re-shoot L1-L6 on the final build; MEDIUM/HIGH/ULTRA sweep; report + dist zip; clips last.
- gapProbe.mjs is a dead end as written: __g.entities() only holds the entities of the chunks still resident (s range 3929-4141 while S.s = 1010), so gaps must be recorded while advancing, not after a jump.
- Bundle per run: git bundle create /downloads/locker-run-v6-<sha>.bundle --all
