// Every number and name in the game. Change things here, not in the code.
export const CONFIG = {
  title: 'Cherry Nitro',
  dedication: 'made for you, with love', // shown under the title
};

export const ROAD = { half: 5.4, lanes: [-4.05, -1.35, 1.35, 4.05] };

export const DRIVE = {
  baseSpeed: 31, accel: 9, trafficSpeed: 12,
  lateral: 9.5, lateralAccel: 11, curvePush: 3.4,
  hitX: 1.45, hitZ: 3.2, nearX: 2.4, invulnerable: 1.7, hitSlow: 0.45,
  hearts: 3, tank: 41, canFuel: 11, canEvery: 420,
  boostTime: 1.5, boostMult: 1.45, nitroNear: 14, nitroCoin: 0.7, nitroDrift: 13,
  jumpSpeed: 7.4, gravity: 13,
  rainGrip: 0.72, coinLineEvery: 85, coinLine: 6,
};

export const UPGRADES = {
  engine: { name: 'Engine', does: 'Higher top speed', per: 1.35 },
  tyres: { name: 'Tyres', does: 'Sharper steering, better in rain', per: 0.085 },
  nitro: { name: 'Nitro', does: 'Longer boosts', per: 0.17 },
  tank: { name: 'Fuel tank', does: 'More fuel at the start', per: 3.2 },
  bumper: { name: 'Bumper', does: 'An extra heart every 2 levels', per: 0.5 },
};
export const UPGRADE_MAX = 8;
export const upgradeCost = (level) => Math.round(60 * Math.pow(1.48, level) / 5) * 5;

export const PETS = {
  mochi: { name: 'Mochi', kind: 'cat', does: 'Close passes give 60% more nitro', near: 1.6 },
  biscuit: { name: 'Biscuit', kind: 'dog', does: 'Coins fly to you from the next lane', magnet: 3.3 },
  boba: { name: 'Boba', kind: 'bunny', does: 'Your first bump costs nothing', shield: 1 },
};

// speed adds to top speed, grip multiplies steering, nitro multiplies boost time, tank adds seconds.
export const CARS = {
  cherry: { name: 'Cherry', body: 'quickstep', paint: '#ff2f7e', does: 'Happy all-rounder', speed: 0, grip: 1, nitro: 1, tank: 0 },
  peachy: { name: 'Peachy', body: 'windshift', paint: '#ff7a4d', does: 'Turns like a dream', speed: 0.5, grip: 1.2, nitro: 1, tank: 0 },
  minty: { name: 'Minty', body: 'skipjack', paint: '#2fd6a8', does: 'Goes for miles on a sip of fuel', speed: 1, grip: 1.05, nitro: 1, tank: 14 },
  taro: { name: 'Taro', body: 'longnote', paint: '#8a4dff', does: 'Nitro lasts and lasts', speed: 1.5, grip: 1.05, nitro: 1.4, tank: 0 },
  nova: { name: 'Nova', body: 'bluehour', paint: '#3c2f9e', does: 'Fastest car in town', speed: 4.5, grip: 1.1, nitro: 1.1, tank: -3 },
};

export const PARTS = [
  { id: 'turbo', name: 'Turbo Heart', does: 'top speed', stat: 'speed', per: 0.8 },
  { id: 'springs', name: 'Cloud Springs', does: 'steering', stat: 'grip', per: 0.05 },
  { id: 'injector', name: 'Sparkle Injector', does: 'boost time', stat: 'nitro', per: 0.1 },
  { id: 'tank', name: 'Big Sip Tank', does: 'fuel', stat: 'tank', per: 2.5 },
];
export const GRADES = ['', 'Bronze', 'Silver', 'Gold'];
export const HELPERS = { magnet: 80, slot: 50 };

export const DISTRICTS = [
  { name: 'Blossom Lane', theme: 'blossom', rival: { name: 'Ruby', kind: 'fox', car: 'peachy', line: 'Cute car. You can admire mine from behind.', look: { glow: '#ff8a2f', vinyl: 'flames', rims: '#17141d' } } },
  { name: 'Neon Downtown', theme: 'neon', rival: { name: 'Bao', kind: 'panda', car: 'minty', line: 'I had three bubble teas. I am VERY awake.', look: { glow: '#3dff9a', vinyl: 'swoosh', rims: '#ffffff' } } },
  { name: 'Sunset Bay', theme: 'bay', rival: { name: 'Bandit', kind: 'raccoon', car: 'taro', line: 'Finders keepers. I found first place.', look: { glow: '#8f3dff', vinyl: 'leopard', rims: '#e0a526' } } },
  { name: 'Starlight Pass', theme: 'star', rival: { name: 'Nova', kind: 'blackcat', car: 'nova', line: 'Everyone knows my tail lights. Nobody knows my headlights.', look: { glow: '#20d8ff', vinyl: 'butterfly', rims: '#a06bff' } } },
];
const STOPS = [
  ['drive', ['Flower delivery', 'Bubble tea run', 'Beach picnic', 'Hot cocoa run']],
  ['drive', ['Birthday cake', 'Late-night ramen', 'Ice cream dash', 'Snow globe drop']],
  ['chase', ['Officer Waffles', 'Waffles returns', 'Waffles at sunset', 'Waffles on ice']],
  ['drive', ['Kitten taxi', 'Concert tickets', 'Surfboard drop', 'Star-gazer taxi']],
  ['garage', ['Build: Turbo Heart', 'Build: Cloud Springs', 'Build: Sparkle Injector', 'Build: Big Sip Tank']],
  ['race', ['Race Ruby', 'Race Bao', 'Race Bandit', 'Race Nova']],
];
export const STOPS_PER = STOPS.length;
export const LEVELS = DISTRICTS.length * STOPS_PER;

export const ROUTES = {
  scenic: { name: 'Scenic road', does: 'Longer and calmer, 40% more coins', length: 1.22, traffic: 0.8, coins: 1.4, ramps: 0.6 },
  shortcut: { name: 'Shortcut', does: 'Short and busy, more jumps', length: 0.88, traffic: 1.25, coins: 1, ramps: 1.8 },
};

/** Level n (0-based). Past the last one the town repeats, harder. */
export function levelAt(n) {
  const lap = Math.floor(n / LEVELS), at = n % LEVELS;
  const d = Math.floor(at / STOPS_PER), s = at % STOPS_PER;
  const [kind, names] = STOPS[s];
  const hard = Math.min(1.35, at / LEVELS + lap * 0.25);
  return {
    n, kind, district: d, name: names[d], theme: DISTRICTS[d].theme, lap,
    rain: (d === 1 && (s === 1 || s === 3)) || (d === 3 && s === 2),
    length: Math.round(1550 + 1150 * Math.min(1, hard)),
    rowGap: 48 - 13 * Math.min(1, hard),
    crowd: 0.24 + 0.62 * Math.min(1.2, hard),
    laneChange: hard < 0.25 ? 0 : 0.12 + 0.2 * hard,
    curve: 0.45 + 0.55 * Math.min(1, hard),
    rivalSpeed: 29.8 + 11.6 * hard,
    copSpeed: 29 + 10.4 * hard,
    reward: Math.round(40 + 60 * hard),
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
