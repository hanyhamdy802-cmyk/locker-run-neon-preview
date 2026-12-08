# LOCKER RUN V6 — third-party licenses

This file lists every external library that ends up in the shipped build (`dist/`), plus the tools
used to build and test it (which are not shipped). Everything else in the game — geometry, textures,
sky, UI, sound and music — is generated in code at runtime. No image, model, font or audio file is
shipped, and no asset from another game is used.

## Shipped in the build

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
