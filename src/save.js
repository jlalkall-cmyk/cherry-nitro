// Progress, kept on the phone.
import { CARS, STYLE, TYRES, UPGRADES } from './data.js';

const KEY = 'cherry-nitro-1';
const fresh = () => ({
  name: '', level: 0, stars: {}, coins: 0, car: 'cherry', cars: ['cherry'], pet: 'mochi', tyres: 'grip', muted: false, tips: {}, losses: {},
  upgrades: Object.fromEntries(Object.keys(UPGRADES).map((k) => [k, 0])), parts: {},
  style: { paint: '', vinyl: '', rims: '', glow: '#ff2f8e', topper: 'lashes', spoiler: '' },
});

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY)), f = fresh();
    if (!s || typeof s !== 'object') return f;
    const out = { ...f, ...s, upgrades: { ...f.upgrades, ...s.upgrades }, style: { ...f.style, ...s.style } };
    // The fuel tank became the gearbox when the game turned into proper racing.
    if (s.upgrades?.tank) { out.upgrades.gearbox = Math.max(out.upgrades.gearbox, s.upgrades.tank); delete out.upgrades.tank; }
    if (out.parts.tank) { out.parts.gears = Math.max(out.parts.gears || 0, out.parts.tank); delete out.parts.tank; }
    if (!TYRES[out.tyres]) out.tyres = f.tyres;
    if (!CARS[out.car]) out.car = 'cherry';
    for (const k in STYLE) if (!STYLE[k].some((o) => o[0] === out.style[k])) out.style[k] = f.style[k];
    return out;
  } catch { return fresh(); }
}
export const save = load();
export function keep() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode: play on without saving */ } }

export const starTotal = () => Object.values(save.stars).reduce((a, b) => a + b, 0);
/** Looks that a jump from one star total to another has just unlocked. */
export function unlockedBetween(before, after) {
  return Object.entries(STYLE).flatMap(([slot, list]) => list.filter((o) => o[2] > before && o[2] <= after).map((o) => ({ slot, id: o[0], name: o[1] })));
}
export const carLook = (over = {}) => ({ car: save.car, name: (save.name || 'CHERRY').toUpperCase(), ...save.style, ...over });
