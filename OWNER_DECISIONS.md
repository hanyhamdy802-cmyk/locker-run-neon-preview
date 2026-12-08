# OWNER_DECISIONS.md — LOCKER RUN V6 (settled decisions, with answer and date)

All dated 2026-12-05 (Cairo time). Source: the owner (Hany) via the main agent.

1. Loops -> REVISED 2026-12-05 16:05 (owner-side spec review): loops stay as the package asks (vertical loop module with explicit up-vector channel, radius 34-56 m, helical offset). The player is surface-locked (follows the track up-vector, not gravity), so the earlier physics objection does not apply; gravity/inertia apply only to jumps and gaps. Banking: 25 deg on normal roads, 35 deg allowed in loops only (package p.22). Original wording kept below for the record: 'Loops -> removed as full circles; replaced by banked curves'.
2. 3g comfort rule -> design guideline used to cap curvature (k <= 3g*0.9 / v^2), not a gate that rejects tracks.
3. WebGL2 -> minimum requirement; unsupported devices get a clear screen (AR + EN), no fallback renderer.
4. Orientation -> portrait 9:16 primary. Wide/desktop screens show the portrait play area pillar-boxed in the center; the game runs normally. No "rotate your phone" gate on desktop. Landscape on phones is also pillar-boxed.
5. FOV -> package values 70 / 82 are vertical (three.js). Fixed: 70 base, 82 at max speed or Boost. Never reinterpret as horizontal (would be 102 vertical in portrait).
6. Camera/layout tests run in portrait; one extra test at 16:9 proves the frame is shown without breaking.
7. Free only: no paid or trial services. No publishing or store/Cloudflare changes without explicit owner permission. Local build only.
8. No copyrighted assets, no imitation of any existing game's environment. All geometry, textures and audio are procedural.

---
## Verbatim record (2026-12-05, relayed by the main agent; closed decision, do not reopen)

Orientation / frame decision, as written:

1. الاتجاه الأساسي portrait بنسبة 9:16.
2. الشاشات العريضة (ديسكتوب) بتعرض مساحة اللعب portrait في النص (pillar-box) واللعبة شغالة عادي. ممنوع بوابة «لف الموبايل» على الديسكتوب.
3. الـFOV: أرقام الباكدج 70 و82 دي رأسية (three.js)، ثبّتها رأسي صريح: 70 أساسي، 82 عند أقصى سرعة. لو حد قراها أفقية في portrait هتبقى 102 رأسي وده تشويه.
4. اختبارات الكاميرا والتخطيط تتعمل على portrait، وزود واحد على 16:9 يثبت إن الإطار بيتعرض من غير كسر.
5. اكتب كل القرارات المحسومة في OWNER_DECISIONS.md في المستودع، بالجواب والتاريخ، زي ما الباكدج بيطلب.
القرار ده مقفول، متسألش فيه تاني.

Spec-guard details: CameraConfig fov = 70, fovMax = 82 (vertical, explicit); max camera angular speed 90 deg/s; follow 7.5 m; height 3.2 m; look-ahead 12 m; damping 0.12 s and 0.18 s. Minimum 1280x720 desktop: centered portrait frame, no rotate gate. Acceptance: at 42 m/s the widest road (10.8 m) 20 m ahead is inside the frustum; first obstacle on the safe route is inside the frustum before the decision distance; proven by numeric test.
7. (main, 17:52) Vertical clearance for self-intersection: 8 m (locked). IMPLEMENTED 2026-12-06 23:10: the guard uses CLR 8 m, obstacle envelope VCLR 10.2 m (8 + 2.2), MINSEP 8 m, in src/main.js:268; the test rows noSelfIntersection and noSelfIntersection_obstacleEnvelope exist in tests/trackTests.mjs. Measured on 60 seeded chains of 50 modules (seeds 1..60): noSelfIntersection 0 of 60 chains violate (1127 pairs allowed by the 8 m rule, 221596 exempt as arc<80 m); noSelfIntersection_obstacleEnvelope FAILS on that first pass, 2 of 60 chains, 46 pairs in the 8..10.2 m band.
CLOSED 2026-12-06 23:10 (commit 12ca6f2): the guard and the test now read the same clearance. The grid cell is 8 m (was 10.2 m, which over-rejected), and the scan is +/-2 cells in y while x and z stay +/-1, so a pair 10.2 m apart vertically is found. Re-measured on 200 seeded chains: 0 violations (was 46 pairs in the 8..10.2 m band on 60 chains).
Guard exemptions, as the guard itself applies them: pairs less than 80 m apart along the path, pairs at horizontal distance >= 6 m, and pairs at vertical distance >= 10.2 m. The test also exempts a pair that is the same vertical-shape instance and uses < 5 m horizontal as its trigger, which is MORE lenient than the guard's 6 m. Which side was wrong: the test was, on both counts (10.2 m grid cell instead of 8 m, and no y scan).
8. (main, 18:53) Jump physics locked to the package: v0 = 10.526316 m/s, g = 27.700831 m/s^2. Derivation: apex = v0^2/(2g) = 2.00 m and airtime = 2 v0/g = 0.76 s, so g = 8*apex/airtime^2 = 8*2.00/0.76^2 = 27.7008 and v0 = g*airtime/2 = 10.5263. Single source: GameConfig.gravity / jumpVelocity (main.js reads them; routeProof duplicates them). Do not retune.
9. (main, 18:53) Self-intersection: 8 m clearance plus obstacle envelope. Guard keeps 10.2 m (8 + 2.2 m tallest obstacle) between road centrelines where horizontal < 6 m (movers sweep inside the road footprint). No best-candidate fallback: whole chain regenerated with seed offset (seed + r*1000003), max 8 retries, retry count recorded per chain, failure after 8 is named. Game: validatedSeed() pre-checks the first 12000 m; beyond that a guard failure falls back and is counted in lateFallbacks.
