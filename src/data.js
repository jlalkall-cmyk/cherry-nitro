import PICKS from './tracks.json' with { type: 'json' };

// Every number and name in the game. Change things here, not in the code.
export const CONFIG = {
  title: 'Cherry Nitro',
  dedication: 'made for you, with love', // shown under the title
};

// Speeds are metres a second, times in seconds.
export const DRIVE = {
  speed: 37, push: 15, brake: 17, pull: 21, turnMax: 2.1, help: 1.18, helpBend: 0.42, helpLine: 1.1,
  driftPull: 1.42, driftDrag: 2.2, scrape: 7, band: 0.045,
  boostTime: 1.5, boostMult: 1.3, towMult: 1.05, nitroNear: 12, nitroDrift: 21, nitroTow: 9, bustTime: 2.4,
  easePace: 0.03, easeMax: 5,
};

export const UPGRADES = {
  engine: { name: 'Engine', does: 'Higher top speed', per: 1.1 },
  tyres: { name: 'Tyres', does: 'Faster through every corner', per: 0.045 },
  nitro: { name: 'Nitro', does: 'Longer boosts', per: 0.17 },
  gearbox: { name: 'Gearbox', does: 'Quicker off the line and out of corners', per: 0.06 },
  bumper: { name: 'Bumper', does: 'Knocks and barriers slow you less', per: 0.08 },
};
export const UPGRADE_MAX = 8;
export const upgradeCost = (level) => Math.round(60 * Math.pow(1.48, level) / 5) * 5;

export const PETS = {
  mochi: { name: 'Mochi', kind: 'cat', does: 'Close passes give twice the nitro', near: 2 },
  biscuit: { name: 'Biscuit', kind: 'dog', does: 'Picks up coins from further away', magnet: 4 },
  boba: { name: 'Boba', kind: 'bunny', does: 'Your first two knocks cost nothing', soft: 2 },
};

// speed adds to top speed; grip, nitro and launch multiply.
export const CARS = {
  cherry: { name: 'Cherry', body: 'quickstep', paint: '#ff2f7e', does: 'Happy all-rounder', speed: 0, grip: 1, nitro: 1, launch: 1 },
  peachy: { name: 'Peachy', body: 'windshift', paint: '#ff7a4d', does: 'Glued to the corners', speed: 0.8, grip: 1.12, nitro: 1, launch: 1 },
  minty: { name: 'Minty', body: 'skipjack', paint: '#2fd6a8', does: 'Leaps off the line', speed: 1.4, grip: 1.05, nitro: 1, launch: 1.25 },
  taro: { name: 'Taro', body: 'longnote', paint: '#8a4dff', does: 'Nitro lasts and lasts', speed: 2.2, grip: 1.05, nitro: 1.4, launch: 1.05 },
  nova: { name: 'Nova', body: 'bluehour', paint: '#3c2f9e', does: 'Fastest car in town', speed: 4.5, grip: 1.1, nitro: 1.1, launch: 1.12 },
};

export const PARTS = [
  { id: 'turbo', name: 'Turbo Heart', does: 'top speed', stat: 'speed', per: 0.7 },
  { id: 'springs', name: 'Cloud Springs', does: 'steering', stat: 'grip', per: 0.025 },
  { id: 'injector', name: 'Sparkle Injector', does: 'boost time', stat: 'nitro', per: 0.1 },
  { id: 'gears', name: 'Zippy Gearbox', does: 'acceleration', stat: 'launch', per: 0.05 },
];
export const GRADES = ['', 'Bronze', 'Silver', 'Gold'];
export const HELPERS = { magnet: 80, slot: 50 };

/** Everyone on the grid. flair nudges how quick they are. */
export const RACERS = {
  ruby: { name: 'Ruby', kind: 'fox', car: 'peachy', flair: 0.012, look: { glow: '#ff8a2f', vinyl: 'flames', rims: '#17141d' } },
  bao: { name: 'Bao', kind: 'panda', car: 'minty', flair: 0.008, look: { glow: '#3dff9a', vinyl: 'swoosh', rims: '#ffffff' } },
  bandit: { name: 'Bandit', kind: 'raccoon', car: 'taro', flair: 0.01, look: { glow: '#8f3dff', vinyl: 'leopard', rims: '#e0a526' } },
  nova: { name: 'Nova', kind: 'blackcat', car: 'nova', flair: 0.014, look: { glow: '#20d8ff', vinyl: 'butterfly', rims: '#a06bff' } },
  clover: { name: 'Clover', kind: 'bunny', car: 'cherry', flair: 0, look: { paint: '#f4eef6', glow: '#3dff9a', vinyl: 'blossom', rims: '#ffffff', topper: 'bunny' } },
  toast: { name: 'Toast', kind: 'dog', car: 'minty', flair: -0.004, look: { paint: '#ffcf3f', glow: '#ff8a2f', rims: '#17141d' } },
  waffles: { name: 'Waffles', kind: 'waffles', car: 'cherry', look: { body: 'broadside', paint: '#2343b8', vinyl: 'swoosh', glow: '#4a7bff', topper: 'siren' } },
};

export const DISTRICTS = [
  { name: 'Blossom Lane', theme: 'blossom', rival: 'ruby', line: 'Cute car. You can admire mine from behind.' },
  { name: 'Neon Downtown', theme: 'neon', rival: 'bao', line: 'I had three bubble teas. I am VERY awake.' },
  { name: 'Sunset Bay', theme: 'bay', rival: 'bandit', line: 'Finders keepers. I found first place.' },
  { name: 'Starlight Pass', theme: 'star', rival: 'nova', line: 'Everyone knows my tail lights. Nobody knows my headlights.' },
];
const STOPS = [
  ['race', ['Blossom Loop', 'Neon Circuit', 'Boardwalk Loop', 'Starlight Ring']],
  ['sprint', ['Petal Sprint', 'Rainy Midnight Dash', 'Palm Tree Sprint', 'Snowfall Sprint']],
  ['chase', ['Officer Waffles', 'Waffles returns', 'Waffles at sunset', 'Waffles on ice']],
  ['race', ['Cherry Grand Prix', 'Downtown Grand Prix', 'Bay Grand Prix', 'Aurora Grand Prix']],
  ['garage', ['Build: Turbo Heart', 'Build: Cloud Springs', 'Build: Sparkle Injector', 'Build: Zippy Gearbox']],
  ['boss', ['Race Ruby', 'Race Bao', 'Race Bandit', 'Race Nova']],
];
export const STOPS_PER = STOPS.length;
export const LEVELS = DISTRICTS.length * STOPS_PER;

export const TYRES = {
  grip: { name: 'Grip tyres', does: 'Best on twisty tracks', speed: 0.98, grip: 1.07, wet: 0.8 },
  slick: { name: 'Speed tyres', does: 'Best on long straights', speed: 1.035, grip: 0.96, wet: 0.72 },
  rain: { name: 'Rain tyres', does: 'Shrug off wet and icy roads', speed: 0.975, grip: 1, wet: 0.98 },
};

const TRACK_LAPS = 3;
/** Level n (0-based). Past the last one the town repeats on new tracks, with faster racers. */
export function levelAt(n) {
  const lap = Math.floor(n / LEVELS), at = n % LEVELS, d = Math.floor(at / STOPS_PER), s = at % STOPS_PER;
  const [kind, names] = STOPS[s], D = DISTRICTS[d], hard = Math.min(1.5, at / LEVELS + lap * 0.3), grown = Math.min(1, at / LEVELS + (lap % 3) * 0.3);
  const gp = s === 3, sprint = kind === 'sprint', names5 = ['clover', 'toast', 'ruby', 'bao', 'bandit', 'nova'].filter((id) => id !== D.rival);
  return {
    n, kind, district: d, name: names[d], theme: D.theme, lap, rival: D.rival, hard,
    rain: (d === 1 && (s === 1 || s === 3)) || (d === 3 && s === 2),
    laps: gp ? 3 : kind === 'race' || kind === 'boss' ? 2 : 1,
    track: { pick: PICKS[at + (lap % TRACK_LAPS) * LEVELS], seed: 11 + (at + (lap % TRACK_LAPS) * LEVELS) * 3 + s, length: Math.round((sprint ? 2150 : kind === 'chase' ? 1900 : gp ? 980 : 1080) * (1 + 0.16 * grown)), twist: 0.45 + 0.5 * grown + (gp ? 0.1 : 0), hills: 3 + 3 * grown },
    field: n === 0 ? ['clover', 'toast', D.rival] : [...names5.slice(0, 4), D.rival],
    traffic: kind === 'chase' ? 9 + d * 2 : 0,
    pace: { chase: 36.4, boss: 37.6 }[kind] + { chase: 13, boss: 19 }[kind] * hard || 38.3 + 19 * hard, paceGrip: (kind === 'chase' ? 1.05 : 1.12) + (kind === 'chase' ? 0.36 : 0.62) * hard,
    reward: Math.round(60 + 60 * hard),
    puzzle: lap ? { types: 8, boxes: 18, slots: 3, hold: 2 } : [
      { types: 5, boxes: 10, slots: 4, hold: 2 }, { types: 6, boxes: 13, slots: 4, hold: 2 },
      { types: 8, boxes: 16, slots: 4, hold: 2 }, { types: 8, boxes: 16, slots: 3, hold: 2 }][d],
  };
}

// Stars unlock looks. Coins only buy performance, so dressing up never costs speed.
export const STYLE = {
  paint: [
    ['', 'Factory', 0], ['#ff2f7e', 'Hot pink', 0], ['#ff9cc4', 'Rose', 3], ['#f4eef6', 'Pearl', 5], ['#7a2bff', 'Ultraviolet', 8], ['#18c8e8', 'Ice blue', 11],
    ['#ffcf3f', 'Honey', 14], ['#2fd6a8', 'Mint', 18], ['#16121f', 'Midnight', 22], ['#c2123c', 'Cherry red', 28], ['#c98a5e', 'Rose gold', 36], ['#e0a526', 'Gold', 50],
  ],
  vinyl: [
    ['', 'None', 0], ['swoosh', 'Swoosh', 1], ['hearts', 'Hearts', 5], ['blossom', 'Blossom', 9], ['flames', 'Flames', 15], ['butterfly', 'Butterflies', 21], ['leopard', 'Leopard', 30],
  ],
  rims: [
    ['', 'Silver', 0], ['#ff5c9d', 'Pink', 2], ['#17141d', 'Black', 6], ['#ffffff', 'White', 10], ['#e0a526', 'Gold', 17], ['#a06bff', 'Violet', 25],
  ],
  glow: [
    ['#ff2f8e', 'Pink', 0], ['', 'None', 0], ['#20d8ff', 'Ice', 4], ['#8f3dff', 'Violet', 7], ['#3dff9a', 'Lime', 13], ['#ff8a2f', 'Peach', 20], ['rainbow', 'Rainbow', 40],
  ],
  topper: [
    ['', 'None', 0], ['lashes', 'Lashes', 0], ['cat', 'Cat ears', 2], ['bow', 'Big bow', 7], ['bunny', 'Bunny ears', 12], ['crown', 'Crown', 45],
  ],
  spoiler: [
    ['', 'Stock', 0], ['heart', 'Heart wing', 19], ['angel', 'Angel wings', 33],
  ],
};
export const STYLE_NAMES = { paint: 'Paint', vinyl: 'Vinyl', rims: 'Rims', glow: 'Underglow', topper: 'Extras', spoiler: 'Spoiler' };
