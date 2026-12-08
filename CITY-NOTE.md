# City + skyline module — 2026-12-08

`assets/city-2026-12-08.js`. Standalone, one `<script>` tag, no build step, no imports.
It replaces the level city's building batches with its own skyline. Track, road, cars,
player and pickups are not touched.

## Install

```html
<script src="assets/city-2026-12-08.js"></script>
```

Put it after the game's module script in `index.html`, next to the neon-edges tag.
On load it waits for `window.__g` / `window.__dbg`, then installs itself.

Explicit calls, if you would rather drive it from code:

```js
window.LOCKER_CITY.install();   // idempotent; safe to call again after a level swap
window.LOCKER_CITY.remove();    // takes the city out and puts the level city back
window.LOCKER_CITY.rebuild();   // re-lay the streets (called automatically on level swap)
window.LOCKER_CITY.stats();     // { volumes, tris, draws, hidden }
```

Handles it uses: `window.__g` (`scene`, `camera`, `S`, `sample`, `rebases`),
`window.__dbg` (`renderer`, for the per-frame hook). If `__g` is missing it does nothing.

## What it draws

Facade textures are sized per band for the distance they are seen from: near band 512x1024,
mid 256x512, far 128x256, about 4.4 MB of canvas in total. The near volumes are 9-20 m wide and
sit 27-50 m from the centreline, so the wall a player passes is never closer than about 17 m and
its window cells stay sharp at that distance.

Coloured facade bands are painted into the facade texture itself, not drawn as separate
geometry, so they are as wide as the face and survive bloom at distance. Each building also
carries its own temperature tint (gold, amber, cyan, ice, violet, magenta) through
`instanceColor`, so a tower is one material end to end.

| Layer | Where | What |
|---|---|---|
| floor | follows the track | dark ribbon so the buildings stand on ground |
| near | 24–48 m back, 60 m behind to 260 m ahead | 6–22 m blocks, 24–40 m towers, window grids, vertical neon strips |
| mid | 60–150 m back | 30–140 m towers, dimmer, fewer strips |
| far | 110–420 m back | 85–250 m skyline, haze baked into the texture, lit crowns |
| signs | over the road every 210 m | abstract lit gantry billboard (no wordmark, no brand name anywhere), plus two generic facade signs |
| mist | 240 m and 430 m rings | two haze curtains that separate the bands |

Palette: near-black blue facades, warm and cool window dots, cyan / violet / gold /
magenta strips, everything unlit (`MeshBasicMaterial`), so the game's bloom does the glow.

## Cost

- 226 instanced boxes (6 facade sets + strips + crowns), **2,712 triangles**, **21 draw calls**
  added on top of the level. No lights, no shadow, no geometry rebuild in the frame loop.
- Six 128×256 canvas textures, generated once at load.
- Per frame: a recycle pass only when the runner has moved 6 m (a few dozen matrix writes),
  plus billboard facing. No allocation in the steady state.
- `renderer.info` resets per composer pass, so a frame-level draw-call diff is not readable
  from the page; the 22 calls and 2,472 tris above are the module's own count. Measure fps on
  the phone.

## How it behaves on bends

Buildings are placed square to the track at their own distance, then pushed outward until they
are clear of the centreline by their own setback at ±44 m of track. That is what keeps the
inside of a curve from growing a wall over the kerb.

## No brand name

There is no wordmark anywhere in the module: the billboard is abstract light bands and a
skyline graphic, and the only text in the whole city is a generic "HOTEL" and a "24".
If a wordmark is ever added it belongs to a separate, owner-approved surface.

## The level city is dimmed, not removed

Every non-shader mesh inside `cityRoot` keeps its props (palms, stalls, spires, landmarks) and is
pushed down to a silhouette: the batch material's colour and emissive are multiplied by
`CFG.levelDim` (0.26). It reaches the level city wherever it lives in the scene, not only
under `cityRoot`, dims each material once, and re-runs whenever the game rebuilds its city. The level's sea and sky shader meshes are untouched. `remove()` restores
the original colours. This is re-applied after every level swap through a wrapper on
`window.__swapCity`.

## The brand word on the road-side billboard

The game draws its own road-side ad billboard with the brand name on it: `src/main.js`, the
512x160 canvas texture behind `lockerMat` (the `fillText('LOCKER', ...)` call). That is game
code, not this module. Until it is removed there, this module hides every mesh whose texture is
that 512x160 canvas (`hideBrandBoards()`). It is a stopgap, not the fix: the word has to come out
of `main.js`.
