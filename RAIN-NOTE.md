# Rain overlay - integration note (2026-12-08)

Standalone drop-in module, built the same way as the city module and the neon-edges pass.

- File: `assets/rain-2026-12-08.js` (classic script, no imports, no build step, no dependency on the game's exports)
- Branch: `rain-2026-12-08` in `hanyhamdy802-cmyk/locker-run-neon-preview`
- API: `window.LOCKER_RAIN.install()` / `window.LOCKER_RAIN.remove()`, plus `rebuild()`, `stats()` and a live `CFG`. It installs itself on load.

## The one line

In `index.html`, straight after the neon-edges tag:

```html
  <script src="assets/rain-2026-12-08.js"></script>
```

Same line for `staging.html`. The tag only has to exist; the module waits for `window.__g` and `window.__dbg` and installs when they appear, so its position in the document does not matter beyond being after nothing in particular.

## What it is

One mesh, one additive draw call, 2400 streaks in a box that travels with the camera and does not rotate:

- streaks are billboarded quads, drawn in the vertex shader, so the geometry is static and nothing is rebuilt per frame
- the box is 20 m wide, 18 m tall, 24 m deep, with 4 m of it behind the camera, so the camera is always inside the rain and the frame is covered wherever it goes, bends included
- the fall wraps in the vertex shader from `uTime`, so the field is completely replaced about once a second and nothing reads as glued to the lens
- streak width is a fixed 1.3 device pixels at any depth, which is what makes it read as fine rain instead of near-fog
- streaks fade out inside 1.5-3.5 m of the lens and past 13-17 m, so nothing is drawn on the near plane or into the horizon
- streaks above the camera's eye line fade to about a quarter, so the rain reads over the dark road and the sky stays clean, as in the two approved mockups

It never touches the game: no material, geometry, camera, track or pickup is read or written. It adds one object to `scene` and takes it out again. No function of the game is wrapped. The per-frame update runs from that object's own `onBeforeRender`, and it rebuilds its own `matrixWorld` there, because the renderer updates the scene's matrices before it draws and the game does not leave matrix auto-update on for us to rely on.

## Install / remove, proven on the live bundle

Served the published page (`staging.html` from `origin/main` at d0e5ce3, byte-identical to the live preview) plus the module tag, then drove the game's own chase camera:

| step | `scene.children` | object present | `stats().installed` |
|---|---|---|---|
| before | 16 | yes | true |
| `remove()` | 15 | no | false |
| `install()` | 16 | yes | true |
| `install()` again | 16 | yes | true (no duplicate) |
| `remove()` | 15 | no | false |

The scene graph is left exactly as it was found; the geometry and material are disposed on remove.

## Frame cost, measured

| | rain off | rain on | delta |
|---|---|---|---|
| draw calls, whole frame | 220 | 221 | +1 |
| triangles, whole frame | 202,492 | 207,292 | +4,800 (2400 quads) |
| per-frame CPU update | - | - | 0.0003 ms |

Whole-frame totals are the composer's full pass stack, read from `renderer.info` with autoReset off, at the s=180 spot. The update does no allocation: one uniform write, one matrix rebuild.

The composite wall clock in headless Chrome (software rasteriser, SwiftShader) went 3.8 ms to 5.2 ms per frame for the same frame. That number overstates the real cost badly: SwiftShader rasterises on the CPU and alpha blending is its worst case, while the added geometry is 4,800 triangles in one call against ~200k in 220 calls. No measurement on a real phone GPU was possible from here.

## Bloom gate and the black asphalt

The composer blooms anything over a luminance of 0.78. One streak adds about 0.13 at the shader, and the neon edge pass picks up its edges on top of that, which is what makes it read brighter against the dark road than against the sky. Measured on the same frame at two spots:

- road area (y 430-844): mean luminance 17.6 -> 18.5, maximum 218 -> 218 (unchanged)
- pixels above the gate: +2 (s=120) and +12 (s=180) inside the road area, +62 and +57 over the whole frame

Those are pixels that were already at 190-218 (road edge lights, lit windows) where a streak lands on top of them. The asphalt between the lights stays black and never crosses the gate.

## Tuning

Everything lives in `CFG` at the top of the file and is live: change a value, call `window.LOCKER_RAIN.rebuild()`, look. `count`, `len`, `alpha`, `px` and `tilt` are the four that change the look.
