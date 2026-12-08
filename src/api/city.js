/* City interface (main 6:28): each level's city is an independent module.
   A module exports/registers a factory:  (scene, THREE) => { update?(dt), dispose?() }
   Nothing else is shared: no imports from main.js, no global state, no dependency on another city. */
const cities = new Map();

export function registerCity(name, factory) {
  if (typeof name !== 'string' || typeof factory !== 'function') throw new Error('registerCity(name, factory)');
  cities.set(name, { factory, inst: null, update: null });
  return true;
}

export function mountCities(scene, THREE, names) {
  const list = names || [...cities.keys()];
  const out = [];
  for (const n of list) {
    const c = cities.get(n);
    if (!c || c.inst) { out.push({ name: n, mounted: !!c }); continue; }
    const inst = c.factory(scene, THREE);
    c.inst = inst || {}; c.update = c.inst && typeof c.inst.update === 'function' ? c.inst.update : null;
    out.push({ name: n, mounted: true, hasUpdate: !!c.update });
  }
  return out;
}

export function updateCities(dt) { for (const c of cities.values()) if (c.update) c.update(dt); }
export function cityList() { return [...cities.keys()].map(n => ({ name: n, mounted: !!cities.get(n).inst })); }
export function disposeCities() { for (const c of cities.values()) { if (c.inst && typeof c.inst.dispose === 'function') c.inst.dispose(); c.inst = null; c.update = null; } }

/* ---- adapter for main's six city modules (main 9:32 item 1) ----------------
   Each module exports meta, environment {sky, fog, lights{sun,hemi,ambient}}
   and build(THREE, {roadHalfWidth, length, seed}) -> {group, update, dispose, stats}.
   One module per level, in level order. */
import * as CITY1 from '../cities/01-coastal.js';
import * as CITY2 from '../cities/02-oldquarter.js';
import * as CITY3 from '../cities/03-industrial.js';
import * as CITY4 from '../cities/04-mountain.js';
import * as CITY5 from '../cities/05-glass.js';
import * as CITY6 from '../cities/06-megacity.js';

export const CITY_MODULES = [CITY1, CITY2, CITY3, CITY4, CITY5, CITY6];

/** level index 0..5 -> module, or null */
export function moduleForLevel(l) { return CITY_MODULES[l] || null; }

/** Apply a module's environment to the live scene.
 *  sky: the module builds its own sky sphere inside its group, so the caller hides the game's sky.
 *  fog: our fog is exponential (FogExp2), the modules give linear near/far, so we take the colour and
 *       keep the tuned density; the density is reported next to the number, never silently swapped.
 *  lights: written into the blend targets so the existing per-frame blend converges on them. */
export function applyCityEnv(env, ctx) {
  if (!env) return null;
  const { scene, hemi, sun, tgt } = ctx;
  const out = {};
  if (env.fog && scene.fog) { scene.fog.color.set(env.fog.color); out.fogColor = env.fog.color; out.fogNear = env.fog.near; out.fogFar = env.fog.far; out.densityKept = scene.fog.density; }
  if (env.lights) {
    const L = env.lights;
    if (hemi && L.hemi) {
      hemi.color.set(L.hemi.sky); hemi.groundColor.set(L.hemi.ground); hemi.intensity = L.hemi.intensity;
      if (tgt) { tgt.hs.set(L.hemi.sky); tgt.hg.set(L.hemi.ground); }
      out.hemi = { sky: L.hemi.sky, ground: L.hemi.ground, intensity: L.hemi.intensity };
    }
    if (sun && L.sun) {
      sun.color.set(L.sun.color); sun.intensity = L.sun.intensity;
      if (L.sun.dir) sun.position.set(L.sun.dir[0] * 100, L.sun.dir[1] * 100, L.sun.dir[2] * 100);
      out.sun = { color: L.sun.color, intensity: L.sun.intensity };
    }
    if (L.ambient) out.ambient = L.ambient;
  }
  return out;
}

/** Build one level's city and return {group, update, dispose, stats, env, info}. */
export function buildCity(THREE, level, opts = {}) {
  const mod = moduleForLevel(level);
  if (!mod || typeof mod.build !== 'function') return null;
  const inst = mod.build(THREE, {
    roadHalfWidth: opts.roadHalfWidth === undefined ? 5.4 : opts.roadHalfWidth,
    length: opts.length === undefined ? 900 : opts.length,
    seed: opts.seed === undefined ? 777 : opts.seed
  });
  return { inst, group: inst.group, update: inst.update, dispose: inst.dispose, stats: inst.stats, env: mod.environment, meta: mod.meta };
}
