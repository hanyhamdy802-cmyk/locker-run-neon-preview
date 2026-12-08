/* Player interface (main 6:28): the game never touches the rider model directly.
   A player module registers itself here and must implement:
     setPose(name)            name: 'ride' | 'push' | 'leanL' | 'leanR' | 'ollie' | 'high' | 'slide' | 'crash' | 'getup' | 'idle'
     updatePlayer(dt, state)  state: { speed, lane, x, inAir, hit, slide, over, t }
   Optional: mount(scene, THREE), ready (bool), clips (string[]).
   Until a module registers, the built-in adapter below drives the model that ships in main.js, so the
   interface is live from day one and swapping the model is a one-line registration. */
const impl = { setPose: null, updatePlayer: null, ready: false, clips: [], name: 'builtin' };

export function registerPlayer(p) {
  if (!p || typeof p.setPose !== 'function' || typeof p.updatePlayer !== 'function') {
    throw new Error('registerPlayer needs setPose(name) and updatePlayer(dt, state)');
  }
  impl.setPose = p.setPose; impl.updatePlayer = p.updatePlayer;
  impl.ready = !!p.ready; impl.clips = p.clips || []; impl.name = p.name || 'external';
  return impl;
}

export function setPose(name) { if (impl.setPose) { impl.setPose(name); return true; } return false; }

export function updatePlayer(dt, state) {
  if (!impl.updatePlayer) return false;
  impl.updatePlayer(dt, {
    speed: state && state.speed || 0,
    lane: state && state.lane || 0,
    x: state && state.x || 0,
    inAir: !!(state && state.inAir),
    hit: !!(state && state.hit),
    slide: !!(state && state.slide),
    over: !!(state && state.over),
    t: state && state.t || 0
  });
  return true;
}

export function playerInfo() { return { name: impl.name, ready: impl.ready, clips: impl.clips.slice() }; }
