# LOCKER RUN V6 — third-party licenses

This file lists what is shipped with the game and the licence each part carries, plus the tools used
to build and test it (which are not shipped). Everything drawn in the game — geometry, textures, sky,
UI, sound and music — is generated in code at runtime. The one exception is the player character: a 3D
model file, `models/player.glb`, which is loaded at runtime. No image, font or audio file is shipped,
and no asset from another game is used.

## Shipped in the build

### models/player.glb — player character model

A 3D character model file, 4,980,932 bytes (character build19), loaded at runtime as the player's
body. It carries two animation clips, `Run` and `Sprint`. It is the only binary asset the game ships;
every other shape and surface is generated in code.

Character model created with Meshy (https://www.meshy.ai) - CC BY 4.0 License
(https://creativecommons.org/licenses/by/4.0/). Modified for LOCKER RUN: re-rigged, re-materialed,
re-animated and partly re-weighted.

#### CC BY 4.0 — what that requires, and how this build meets it

The model is output of a Meshy account on the Free plan (no paid subscription, no payment method), and
Meshy licenses Free-plan output under Creative Commons Attribution 4.0 International. That licence
permits commercial use and modification, on condition that credit is given, a link to the licence is
included, and any changes are indicated. All three are done: the attribution above appears in this
file, on the start screen and in the Settings panel, each with the licence link, and the changes are
named in it. Nothing suggests Meshy endorses the game.

### three.js 0.187.0 — MIT

Bundled into `dist/assets/index-*.js`. The build imports the library itself and one helper from the
same package (`three/examples/jsm/utils/BufferGeometryUtils.js`, part of three.js and covered by the
same MIT license).

```
The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

## Build and test tools (not shipped)

These run on the developer machine and are not part of `dist/`:

- Vite 8.4.1 — MIT. Bundles and minifies the game.
- puppeteer-core 26.0.0 — Apache-2.0. Drives headless Chrome for the automated tests only.

## Fonts

The game uses the system UI font stack (`system-ui, "Segoe UI", Tahoma, sans-serif`) already
installed on the player's device. No font file is bundled or downloaded.
