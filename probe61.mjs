import { open } from './tests/lib.mjs';
const { b, p } = await open({ w: 390, h: 844, dpr: 2, mobile: true, touch: true });
await p.waitForFunction(() => window.__avatar && window.__avatar.ready === true, { timeout: 90000 }).catch(() => {});
const r = await p.evaluate(() => {
  const g = __g, S = g.S, out = {};
  g.startRun(7, 0); S.run = true;
  for (let i = 0; i < 120; i++) { S.invul = 1e9; g.upd(1 / 60); }
  const R = window.__rider, m = window.__avatarModel;
  const V = new (window.THREE ? THREE.Vector3 : Object)();
  const feet = R.feet.map(f => { const v = new THREE.Vector3(); f.getWorldPosition(v); const l = window.__player ? __player.worldToLocal(v.clone()) : v; return { n: f.name, y: +v.y.toFixed(3) }; });
  const bb = new THREE.Box3().setFromObject(m, true);
  out.feetWorldY = feet; out.deckLock = window.__deckLock;
  out.bboxH = +(bb.max.y - bb.min.y).toFixed(2); out.boardY = +R.board.position.y.toFixed(3); out.DECK_TOP = +R.DECK_TOP.toFixed(3);
  out.charY = +window.__rider.charLean.position.y.toFixed(3);
  // L6 numbers
  g.advance(14700); for (let i = 0; i < 240; i++) { S.invul = 1e9; g.upd(1 / 60); }
  g.render();
  out.l6 = { v: +S.speed.toFixed(1), fov: +(g.camera ? g.camera.fov : NaN), slines: +(window.__slines ? window.__slines.style.opacity : NaN) };
  const t0 = performance.now(); g.render(); out.renderMs = +(performance.now() - t0).toFixed(0);
  out.calls = g.info ? g.info.calls : null; out.tris = g.info ? g.info.tris : null;
  return out;
});
await p.screenshot({ path: '/downloads/rider_L6_42edf48.png' });
console.log(JSON.stringify(r));
await b.close(); process.exit(0);
