// Progress, kept on the phone. Nothing here may ever throw a save away.
import { CARS, GADGETS, PARTS, PETS, RACERS, STYLE, TYRES, UPGRADES, levelAt } from './data.js';

const KEY = 'cherry-nitro-1', SPARE = 'cherry-nitro-1-before-v2';
const fresh = () => ({
  v: 2, name: '', level: 0, stars: {}, coins: 0, car: 'cherry', cars: ['cherry'], pet: 'mochi', pets: ['mochi', 'biscuit', 'boba'], tyres: 'grip', muted: false, tips: {}, losses: {},
  upgrades: Object.fromEntries(Object.keys(UPGRADES).map((k) => [k, 0])), parts: {}, gadgets: [], wearing: [], driven: {}, looks: [],
  style: { paint: '', vinyl: '', rims: '', glow: '#ff2f8e', topper: 'lashes', spoiler: '', smoke: '#ff9fd0', flame: '' },
  stats: { races: 0, wins: 0, podiums: 0, drifts: 0, passes: 0, boosts: 0, bosses: 0, escapes: 0, knockouts: 0, builds: 0, earned: 0, daily: 0 },
  versus: {}, stickers: {}, recent: [], gift: { day: 0, count: 0 }, dailyWon: 0, presents: {}, crowns: {}, kits: {}, cups: {}, news: 2,
});
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), list = (v, or) => (Array.isArray(v) ? v : or);

/** Bring any older save up to date. Everything earned is kept; only new things are added. */
export function upgradeSave(s) {
  const f = fresh(), old = !(s.v >= 2);
  const out = { ...f, ...s, v: 2 };
  for (const k of ['upgrades', 'style', 'stats', 'gift']) out[k] = { ...f[k], ...obj(s[k]) };
  for (const k of ['stars', 'parts', 'tips', 'losses', 'driven', 'versus', 'stickers', 'presents', 'crowns', 'kits', 'cups']) out[k] = { ...obj(s[k]) };
  out.cars = [...list(s.cars, f.cars)]; out.pets = [...new Set([...f.pets, ...list(s.pets, [])])];
  for (const k of ['gadgets', 'wearing', 'looks', 'recent']) out[k] = [...list(s[k], [])];
  // The fuel tank became the gearbox when the game turned into proper racing.
  if (out.upgrades.tank) out.upgrades.gearbox = Math.max(out.upgrades.gearbox, out.upgrades.tank);
  if (out.parts.tank) out.parts.gears = Math.max(out.parts.gears || 0, out.parts.tank);
  delete out.upgrades.tank; delete out.parts.tank;
  if (old) {
    // Levels already beaten count: their cars, parts and wins are handed over, whatever they were called then.
    out.news = 0; let builds = 0;
    for (let n = 0; n < out.level; n++) {
      const l = levelAt(n), stars = out.stars[n] || 0;
      if (l.kind === 'garage') { builds++; out.parts[l.part] = Math.max(out.parts[l.part] || 0, 1); continue; }
      out.stats.races++;
      if (l.kind === 'boss') {
        const car = RACERS[l.rival].car; if (!out.cars.includes(car)) out.cars.push(car);
        out.stats.bosses++; out.stats.wins++; const r = (out.versus[l.rival] ||= { w: 0, l: 0, got: 0 }); r.w++;
      } else if (l.kind === 'chase') { out.stats.escapes++; (out.versus.waffles ||= { w: 0, l: 0, got: 0 }).w++; }
      else { out.stats.podiums++; if (stars === 3) out.stats.wins++; }
    }
    out.stats.builds = Math.max(out.stats.builds, builds);
  }
  if (!CARS[out.car] || !out.cars.includes(out.car)) out.car = 'cherry';
  if (!PETS[out.pet]) out.pet = 'mochi';
  if (!TYRES[out.tyres]) out.tyres = 'grip';
  out.wearing = out.wearing.filter((g) => GADGETS[g] && out.gadgets.includes(g));
  for (const k in STYLE) if (!STYLE[k].some((o) => o[0] === out.style[k])) out.style[k] = f.style[k];
  for (const p of PARTS) if (out.parts[p.id] === undefined) out.parts[p.id] = 0;
  return out;
}

function load() {
  let text = null;
  try { text = localStorage.getItem(KEY); } catch { /* no storage here */ }
  if (!text) return fresh();
  // Keep an untouched copy of the first save that came from an older version.
  try { if (!(JSON.parse(text).v >= 2) && !localStorage.getItem(SPARE)) localStorage.setItem(SPARE, text); } catch { try { localStorage.setItem(SPARE + '-unread', text); } catch { /* full */ } }
  try { const s = JSON.parse(text); return s && typeof s === 'object' ? upgradeSave(s) : fresh(); } catch { return fresh(); }
}
export const save = typeof localStorage === 'undefined' ? fresh() : load();
export function keep() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode: play on without saving */ } }

export const starTotal = () => Object.values(save.stars).reduce((a, b) => a + b, 0);
/** A look is yours by stars, by buying it, or as a present. */
export const hasLook = (slot, o) => (o[3] || o[2] < 0 ? save.looks.includes(slot + ':' + o[0]) : starTotal() >= o[2]);
/** Looks that a jump from one star total to another has just unlocked. */
export function unlockedBetween(before, after) {
  return Object.entries(STYLE).flatMap(([slot, items]) => items.filter((o) => o[2] > before && o[2] <= after).map((o) => ({ slot, id: o[0], name: o[1] })));
}
export const carLook = (over = {}) => ({ ...(CARS[save.car].from === 'waffles' ? { siren: true } : {}), car: save.car, name: (save.name || 'CHERRY').toUpperCase(), ...save.style, ...over });
